import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { Pool } from 'pg';
import type { UpsertCvDto } from './dto/upsert-cv.dto';

const FOREIGN_KEY_VIOLATION = '23503';

export class CvRepository {
  constructor(private readonly pool: Pool) {}

  async replace(collaboratorId: string, cv: UpsertCvDto) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const isCollaborator = await client.query(
        'SELECT 1 FROM identity.collaborators WHERE user_id = $1',
        [collaboratorId],
      );
      if (isCollaborator.rowCount === 0) {
        throw new ForbiddenException('Seul un collaborateur peut avoir un CV');
      }

      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO identity.cvs (function, biography, collaborator_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (collaborator_id)
         DO UPDATE SET function = EXCLUDED.function, biography = EXCLUDED.biography
         RETURNING id`,
        [cv.jobFunction, cv.biography ?? null, collaboratorId],
      );
      const cvId = rows[0]!.id;

      await client.query('DELETE FROM identity.experiences WHERE cv_id = $1', [cvId]);
      await client.query('DELETE FROM identity.cv_skills WHERE cv_id = $1', [cvId]);

      for (const e of cv.experiences) {
        await client.query(
          `INSERT INTO identity.experiences (cv_id, name, start_date, end_date, activity)
           VALUES ($1, $2, $3, $4, $5)`,
          [cvId, e.name, e.startDate, e.endDate ?? null, e.activity ?? null],
        );
      }
      for (const s of cv.skills) {
        await client.query(
          `INSERT INTO identity.cv_skills (cv_id, skill_id, function) VALUES ($1, $2, $3)`,
          [cvId, s.skillId, s.context ?? null],
        );
      }

      await client.query('COMMIT');
      return this.findByCollaborator(collaboratorId);
    } catch (error) {
      await client.query('ROLLBACK');
      if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
        throw new BadRequestException('Compétence inconnue');
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async findByCollaborator(collaboratorId: string) {
    const cv = await this.pool.query(
      `SELECT id, function AS "jobFunction", biography FROM identity.cvs WHERE collaborator_id = $1`,
      [collaboratorId],
    );
    if (!cv.rows[0]) return null;
    const id = cv.rows[0].id;
    const experiences = await this.pool.query(
      `SELECT id, name, start_date AS "startDate", end_date AS "endDate", activity
         FROM identity.experiences WHERE cv_id = $1 ORDER BY start_date DESC`,
      [id],
    );
    const skills = await this.pool.query(
      `SELECT skill_id AS "skillId", function AS context FROM identity.cv_skills WHERE cv_id = $1`,
      [id],
    );
    return { ...cv.rows[0], experiences: experiences.rows, skills: skills.rows };
  }
}