import * as migration_20260918_151419_initial from './20260918_151419_initial';
import * as migration_20261210_111734_records from './20261210_111734_records';

export const migrations = [
  {
    up: migration_20260918_151419_initial.up,
    down: migration_20260918_151419_initial.down,
    name: '20260918_151419_initial',
  },
  {
    up: migration_20261210_111734_records.up,
    down: migration_20261210_111734_records.down,
    name: '20261210_111734_records'
  },
];
