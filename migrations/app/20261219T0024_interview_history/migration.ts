#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/30fd5c34545deab4690ab8f48176c18705de11b3f523d78a75a5976b6410e890/contract';
import endContract from '../../snapshots/30fd5c34545deab4690ab8f48176c18705de11b3f523d78a75a5976b6410e890/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Feedback',
        columns: [
          col('createdAt', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('improvements', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('interviewId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('overallScore', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('questions', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [
          primaryKey(['interviewId']),
          checkExpression('valid_overall_score_e14a4eeb', sql`"overallScore" BETWEEN 0 AND 100`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Interview',
        columns: [
          col('completedAt', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('roleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sessionHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startedAt', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('truncated', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'InterviewQuestion',
        columns: [
          col('interviewId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('questionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['interviewId', 'position']),
          checkExpression('positive_question_position_4dfe36f4', sql`position > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'JobRole',
        columns: [
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Question',
        columns: [
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('roleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'TranscriptMessage',
        columns: [
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('interviewId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('questionPosition', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('speaker', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('positive_message_position_4dfe36f4', sql`position > 0`),
          checkExpression('valid_speaker_ada5bf55', sql`speaker IN ('assistant', 'user')`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'InterviewQuestion',
        constraint: 'InterviewQuestion_interviewId_questionId_key',
        columns: ['interviewId', 'questionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'JobRole',
        constraint: 'JobRole_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'JobRole',
        constraint: 'JobRole_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Question',
        constraint: 'Question_roleId_text_key',
        columns: ['roleId', 'text'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TranscriptMessage',
        constraint: 'TranscriptMessage_interviewId_position_key',
        columns: ['interviewId', 'position'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Interview',
        index: 'Interview_session_history_idx_4d9dbe33',
        columns: ['sessionHash', { name: 'completedAt', direction: 'desc' }],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_interviewId_fkey',
          columns: ['interviewId'],
          references: { schema: 'public', table: 'Interview', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Interview',
        foreignKey: {
          name: 'Interview_roleId_fkey',
          columns: ['roleId'],
          references: { schema: 'public', table: 'JobRole', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InterviewQuestion',
        foreignKey: {
          name: 'InterviewQuestion_interviewId_fkey',
          columns: ['interviewId'],
          references: { schema: 'public', table: 'Interview', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InterviewQuestion',
        foreignKey: {
          name: 'InterviewQuestion_questionId_fkey',
          columns: ['questionId'],
          references: { schema: 'public', table: 'Question', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Question',
        foreignKey: {
          name: 'Question_roleId_fkey',
          columns: ['roleId'],
          references: { schema: 'public', table: 'JobRole', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TranscriptMessage',
        foreignKey: {
          name: 'TranscriptMessage_interviewId_questionPosition_fkey',
          columns: ['interviewId', 'questionPosition'],
          references: {
            schema: 'public',
            table: 'InterviewQuestion',
            columns: ['interviewId', 'position'],
          },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
