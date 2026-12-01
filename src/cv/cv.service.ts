import { BadRequestException, Injectable } from '@nestjs/common';
import { CvRepository } from './cv.repository';
import type { UpsertCvDto } from './dto/upsert-cv.dto';

@Injectable()
export class CvService {
  constructor(private readonly cvs: CvRepository) {}

  replace(collaboratorId: string, dto: UpsertCvDto) {
    const today = new Date().toISOString().slice(0, 10);

    for (const e of dto.experiences) {
      if (e.startDate > today || (e.endDate && e.endDate > today)) {
        throw new BadRequestException('Une date ne peut pas être dans le futur');
      }
      if (e.endDate && e.endDate < e.startDate) {
        throw new BadRequestException('La date de fin est antérieure au début');
      }
    }
    const ids = dto.skills.map((s) => s.skillId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Une compétence ne peut figurer qu\'une fois');
    }
    return this.cvs.replace(collaboratorId, dto);
  }

  get(collaboratorId: string) {
    return this.cvs.findByCollaborator(collaboratorId);
  }
}