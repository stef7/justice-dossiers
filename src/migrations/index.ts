import * as migration_20260918_151419_initial from './20260918_151419_initial';
import * as migration_20261210_111734_records from './20261210_111734_records';
import * as migration_20261210_113332_cases from './20261210_113332_cases';
import * as migration_20261210_114956_connector from './20261210_114956_connector';
import * as migration_20261210_125058_review_fixes from './20261210_125058_review_fixes';
import * as migration_20261210_131643_case_deletion from './20261210_131643_case_deletion';
import * as migration_20261211_080439_citations from './20261211_080439_citations';
import * as migration_20261211_083824_media_sha256 from './20261211_083824_media_sha256';
import * as migration_20261211_085001_connector_media from './20261211_085001_connector_media';
import * as migration_20261211_085020_connector_attach_file from './20261211_085020_connector_attach_file';
import * as migration_20261211_091354_connector_request_upload from './20261211_091354_connector_request_upload';
import * as migration_20261211_140317_terms from './20261211_140317_terms';
import * as migration_20261211_140400_seed_terms from './20261211_140400_seed_terms';
import * as migration_20261211_141010_people from './20261211_141010_people';
import * as migration_20261211_141856_source_dates from './20261211_141856_source_dates';
import * as migration_20261211_143339_sharing from './20261211_143339_sharing';
import * as migration_20261211_152706_matter_status from './20261211_152706_matter_status';
import * as migration_20261211_153543_audience from './20261211_153543_audience';
import * as migration_20261211_154225_pseudonym from './20261211_154225_pseudonym';
import * as migration_20261211_225746_optional_reference from './20261211_225746_optional_reference';
import * as migration_20261212_163809_provisions from './20261212_163809_provisions';
import * as migration_20261213_010124_saved_views from './20261213_010124_saved_views';
import * as migration_20261213_015637_remove_protected_words from './20261213_015637_remove_protected_words';
import * as migration_20261213_015803_remove_pseudonymous_tick from './20261213_015803_remove_pseudonymous_tick';
import * as migration_20261213_020242_media_folders from './20261213_020242_media_folders';
import * as migration_20261213_023552_compilations from './20261213_023552_compilations';
import * as migration_20261213_023752_citation_compilation from './20261213_023752_citation_compilation';
import * as migration_20261213_080523_matter_short_name from './20261213_080523_matter_short_name';
import * as migration_20261213_094530_connector_view_tools from './20261213_094530_connector_view_tools';
import * as migration_20261213_101443_deadline_outcomes from './20261213_101443_deadline_outcomes';

export const migrations = [
  {
    up: migration_20260918_151419_initial.up,
    down: migration_20260918_151419_initial.down,
    name: '20260918_151419_initial',
  },
  {
    up: migration_20261210_111734_records.up,
    down: migration_20261210_111734_records.down,
    name: '20261210_111734_records',
  },
  {
    up: migration_20261210_113332_cases.up,
    down: migration_20261210_113332_cases.down,
    name: '20261210_113332_cases',
  },
  {
    up: migration_20261210_114956_connector.up,
    down: migration_20261210_114956_connector.down,
    name: '20261210_114956_connector',
  },
  {
    up: migration_20261210_125058_review_fixes.up,
    down: migration_20261210_125058_review_fixes.down,
    name: '20261210_125058_review_fixes',
  },
  {
    up: migration_20261210_131643_case_deletion.up,
    down: migration_20261210_131643_case_deletion.down,
    name: '20261210_131643_case_deletion',
  },
  {
    up: migration_20261211_080439_citations.up,
    down: migration_20261211_080439_citations.down,
    name: '20261211_080439_citations',
  },
  {
    up: migration_20261211_083824_media_sha256.up,
    down: migration_20261211_083824_media_sha256.down,
    name: '20261211_083824_media_sha256',
  },
  {
    up: migration_20261211_085001_connector_media.up,
    down: migration_20261211_085001_connector_media.down,
    name: '20261211_085001_connector_media',
  },
  {
    up: migration_20261211_085020_connector_attach_file.up,
    down: migration_20261211_085020_connector_attach_file.down,
    name: '20261211_085020_connector_attach_file',
  },
  {
    up: migration_20261211_091354_connector_request_upload.up,
    down: migration_20261211_091354_connector_request_upload.down,
    name: '20261211_091354_connector_request_upload',
  },
  {
    up: migration_20261211_140317_terms.up,
    down: migration_20261211_140317_terms.down,
    name: '20261211_140317_terms',
  },
  {
    up: migration_20261211_140400_seed_terms.up,
    down: migration_20261211_140400_seed_terms.down,
    name: '20261211_140400_seed_terms',
  },
  {
    up: migration_20261211_141010_people.up,
    down: migration_20261211_141010_people.down,
    name: '20261211_141010_people',
  },
  {
    up: migration_20261211_141856_source_dates.up,
    down: migration_20261211_141856_source_dates.down,
    name: '20261211_141856_source_dates',
  },
  {
    up: migration_20261211_143339_sharing.up,
    down: migration_20261211_143339_sharing.down,
    name: '20261211_143339_sharing',
  },
  {
    up: migration_20261211_152706_matter_status.up,
    down: migration_20261211_152706_matter_status.down,
    name: '20261211_152706_matter_status',
  },
  {
    up: migration_20261211_153543_audience.up,
    down: migration_20261211_153543_audience.down,
    name: '20261211_153543_audience',
  },
  {
    up: migration_20261211_154225_pseudonym.up,
    down: migration_20261211_154225_pseudonym.down,
    name: '20261211_154225_pseudonym',
  },
  {
    up: migration_20261211_225746_optional_reference.up,
    down: migration_20261211_225746_optional_reference.down,
    name: '20261211_225746_optional_reference',
  },
  {
    up: migration_20261212_163809_provisions.up,
    down: migration_20261212_163809_provisions.down,
    name: '20261212_163809_provisions',
  },
  {
    up: migration_20261213_010124_saved_views.up,
    down: migration_20261213_010124_saved_views.down,
    name: '20261213_010124_saved_views',
  },
  {
    up: migration_20261213_015637_remove_protected_words.up,
    down: migration_20261213_015637_remove_protected_words.down,
    name: '20261213_015637_remove_protected_words',
  },
  {
    up: migration_20261213_015803_remove_pseudonymous_tick.up,
    down: migration_20261213_015803_remove_pseudonymous_tick.down,
    name: '20261213_015803_remove_pseudonymous_tick',
  },
  {
    up: migration_20261213_020242_media_folders.up,
    down: migration_20261213_020242_media_folders.down,
    name: '20261213_020242_media_folders',
  },
  {
    up: migration_20261213_023552_compilations.up,
    down: migration_20261213_023552_compilations.down,
    name: '20261213_023552_compilations',
  },
  {
    up: migration_20261213_023752_citation_compilation.up,
    down: migration_20261213_023752_citation_compilation.down,
    name: '20261213_023752_citation_compilation',
  },
  {
    up: migration_20261213_080523_matter_short_name.up,
    down: migration_20261213_080523_matter_short_name.down,
    name: '20261213_080523_matter_short_name',
  },
  {
    up: migration_20261213_094530_connector_view_tools.up,
    down: migration_20261213_094530_connector_view_tools.down,
    name: '20261213_094530_connector_view_tools',
  },
  {
    up: migration_20261213_101443_deadline_outcomes.up,
    down: migration_20261213_101443_deadline_outcomes.down,
    name: '20261213_101443_deadline_outcomes'
  },
];
