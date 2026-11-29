import type { Pool } from 'pg';
import { EmailAlreadyUsedError } from '../auth/auth.errors';
import type { AccountStatus, LoginThrottleState, NewUser, Role, User } from './user.types';
import type { UsersRepository } from './users.repository';

type UserRow = {
  id: string;
  last_name: string;
  first_name: string;
  phone_number: string;
  email: string;
  profession: string;
  password_hash: string;
  is_suspended: boolean;
  roles: string[];
  created_at: Date;
  updated_at: Date;
};

// Constante, jamais construite depuis une saisie : sûre à interpoler.
// Les rôles viennent de la présence dans delegators / collaborators.
const SELECT_USER = `
  SELECT u.id, u.last_name, u.first_name, u.phone_number, u.email, u.profession,
         u.password_hash, u.is_suspended, u.created_at, u.updated_at,
         ARRAY_REMOVE(ARRAY[
           CASE WHEN d.user_id IS NOT NULL THEN 'delegator' END,
           CASE WHEN c.user_id IS NOT NULL THEN 'collaborator' END
         ], NULL) AS roles
    FROM identity.users u
    LEFT JOIN identity.delegators d ON d.user_id = u.id
    LEFT JOIN identity.collaborators c ON c.user_id = u.id`;

const UNIQUE_VIOLATION = '23505';

export class PgUsersRepository implements UsersRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: NewUser): Promise<User> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO identity.users
           (last_name, first_name, phone_number, email, profession, password_hash, accept_cgu)
         VALUES ($1, $2, $3, $4, $5, $6, true)
         RETURNING id`,
        [
          input.lastName,
          input.firstNames,
          input.phone,
          input.email.toLowerCase(),
          input.profession,
          input.passwordHash,
        ],
      );
      const userId = rows[0]!.id;
      if (input.roles.includes('delegator' as Role)) {
        await client.query('INSERT INTO identity.delegators (user_id) VALUES ($1)', [userId]);
      }
      if (input.roles.includes('collaborator' as Role)) {
        await client.query('INSERT INTO identity.collaborators (user_id) VALUES ($1)', [userId]);
      }
      await client.query('COMMIT');
      const created = await this.findById(userId);
      return created!;
    } catch (error) {
      await client.query('ROLLBACK');
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) throw new EmailAlreadyUsedError();
      throw error;
    } finally {
      client.release();
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    const { rows } = await this.pool.query<UserRow>(`${SELECT_USER} WHERE u.email = $1`, [
      email.toLowerCase(),
    ]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.pool.query<UserRow>(`${SELECT_USER} WHERE u.id = $1`, [id]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  // PROVISOIRE : la base commune n'a pas ces colonnes (blocage = table login_attempts).
  // À remplacer quand on aura vu le service de connexion.
  async saveLoginThrottle(_userId: string, _state: LoginThrottleState): Promise<void> {
    return;
  }
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    lastName: row.last_name,
    firstNames: row.first_name,
    phone: row.phone_number,
    email: row.email,
    profession: row.profession,
    passwordHash: row.password_hash,
    roles: row.roles as Role[],
    status: (row.is_suspended ? 'suspended' : 'active') as AccountStatus,
    failedLoginCount: 0,
    lastFailedLoginAt: null,
    lockedUntil: null,
    termsAcceptedAt: row.created_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}