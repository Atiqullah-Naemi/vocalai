#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/30fd5c34545deab4690ab8f48176c18705de11b3f523d78a75a5976b6410e890/contract';
import startContract from '../../snapshots/30fd5c34545deab4690ab8f48176c18705de11b3f523d78a75a5976b6410e890/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cf58ea177212837c8d638bfcf67e9de3d1c666e7e56ec36a0df30f971324811d/contract';
import endContract from '../../snapshots/cf58ea177212837c8d638bfcf67e9de3d1c666e7e56ec36a0df30f971324811d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Interview',
        column: col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.dropNotNull({ schema: 'public', table: 'Interview', column: 'sessionHash' }),
      // Neon owns the referenced table; keep it outside the app contract.
      this.addForeignKey({
        schema: 'public',
        table: 'Interview',
        foreignKey: {
          name: 'Interview_userId_fkey',
          columns: ['userId'],
          references: { schema: 'neon_auth', table: 'user', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      // NOT VALID exempts existing rows only. New inserts and updates require an owner.
      rawSql({
        id: 'check.public.Interview.require_owner',
        label: 'Require ownership on new interview writes',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: { schema: 'public', objectType: 'checkConstraint', table: 'Interview', name: 'Interview_require_owner' },
        },
        precheck: [],
        execute: [{
          description: 'Preserve legacy interviews and require owners going forward',
          sql: 'ALTER TABLE "public"."Interview" ADD CONSTRAINT "Interview_require_owner" CHECK ("userId" IS NOT NULL) NOT VALID',
        }],
        postcheck: [{
          description: 'Verify ownership check exists',
          sql: `SELECT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public."Interview"'::regclass AND conname = 'Interview_require_owner' AND contype = 'c') AS result`,
        }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Interview',
        index: 'Interview_user_history_idx_6d5c07c5',
        columns: [
          'userId',
          { name: 'completedAt', direction: 'desc' },
          { name: 'id', direction: 'desc' },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
