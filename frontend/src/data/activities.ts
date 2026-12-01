// Activities bundled from attractions.csv (2026-11-27): for
// each location, the two best attractions per interest tag
// (highest confidence first), so any set of interests the
// user picked has real activities to show on the stop
// detail screen. Attractions that need more than a day
// (Haramosh Valley, Phander Valley) are left out: they are
// multi-day expeditions, not day activities. A "1 day"
// visit time means the activity fills a whole day, per the
// planner rules spec section 6; it is kept, not parsed as a
// number. Entry fees are the CSV range; a blank fee means
// "not listed", never "free".
import type { DestinationId, InterestTag } from '../types/trip-setup';

export type Activity = {
  id: string;
  locationId: DestinationId;
  name: string;
  tags: InterestTag[];
  visitHours: string;
  feeLowPkr: number | null;
  feeHighPkr: number | null;
};

export const ACTIVITIES: readonly Activity[] = [
  { id: 'hunza_altit_fort', locationId: 'hunza', name: 'Altit Fort', tags: ['culture'], visitHours: '1.5', feeLowPkr: 650, feeHighPkr: 1650 },
  { id: 'hunza_attabad_lake', locationId: 'hunza', name: 'Attabad Lake', tags: ['nature', 'relaxation', 'adventure'], visitHours: '2', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'hunza_eagles_nest', locationId: 'hunza', name: 'Eagle\'s Nest Viewpoint (Duikar)', tags: ['nature', 'relaxation'], visitHours: '2', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'hunza_ondra_fort', locationId: 'hunza', name: 'Ondra Fort', tags: ['culture', 'trekking'], visitHours: '2-3', feeLowPkr: null, feeHighPkr: null },
  { id: 'hunza_passu_glacier', locationId: 'hunza', name: 'Passu Glacier', tags: ['nature', 'adventure', 'trekking'], visitHours: '3-4', feeLowPkr: null, feeHighPkr: null },
  { id: 'skardu_manthoka_waterfall', locationId: 'skardu', name: 'Manthoka Waterfall', tags: ['nature', 'adventure'], visitHours: '2-3', feeLowPkr: null, feeHighPkr: null },
  { id: 'skardu_satpara_lake', locationId: 'skardu', name: 'Satpara Lake', tags: ['nature', 'relaxation'], visitHours: '2-3', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'skardu_basho_valley', locationId: 'skardu', name: 'Basho Valley', tags: ['nature', 'trekking', 'relaxation'], visitHours: '4-6', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'skardu_chunda_valley', locationId: 'skardu', name: 'Chunda Valley', tags: ['nature', 'relaxation', 'culture'], visitHours: '2-3', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'skardu_katpana_cold_desert', locationId: 'skardu', name: 'Katpana Cold Desert', tags: ['nature', 'adventure'], visitHours: '1.5', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'skardu_kharpocho_fort', locationId: 'skardu', name: 'Kharpocho Fort', tags: ['culture', 'nature'], visitHours: '1.5', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'skardu_deosai_national_park', locationId: 'skardu', name: 'Deosai National Park', tags: ['nature', 'adventure', 'trekking'], visitHours: '8', feeLowPkr: 500, feeHighPkr: 2000 },
  { id: 'gilgit_kargah_buddha', locationId: 'gilgit', name: 'Kargah Buddha', tags: ['culture'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'gilgit_naltar_valley', locationId: 'gilgit', name: 'Naltar Valley', tags: ['nature', 'adventure', 'trekking'], visitHours: '6', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'gilgit_rakaposhi_viewpoint', locationId: 'gilgit', name: 'Rakaposhi Viewpoint', tags: ['nature', 'relaxation'], visitHours: '1-2', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'gilgit_bagrot_valley', locationId: 'gilgit', name: 'Bagrot Valley', tags: ['nature', 'trekking'], visitHours: '4', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'gilgit_chilidaar_forest', locationId: 'gilgit', name: 'Chilidaar Forest', tags: ['nature', 'relaxation'], visitHours: '1-2', feeLowPkr: null, feeHighPkr: null },
  { id: 'gilgit_chinese_cemetery', locationId: 'gilgit', name: 'Chinese Cemetery, Danyore', tags: ['culture'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'gilgit_danyore_suspension_bridge', locationId: 'gilgit', name: 'Danyore Suspension Bridge (Beranu Bridge)', tags: ['culture', 'adventure'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'naran_batakundi', locationId: 'naran', name: 'Batakundi', tags: ['nature', 'relaxation'], visitHours: '1-2', feeLowPkr: null, feeHighPkr: null },
  { id: 'naran_dudipatsar_lake', locationId: 'naran', name: 'Dudipatsar Lake', tags: ['nature', 'trekking', 'adventure'], visitHours: '7', feeLowPkr: null, feeHighPkr: null },
  { id: 'naran_kunhar_river', locationId: 'naran', name: 'Kunhar River Rafting', tags: ['adventure', 'nature'], visitHours: '1', feeLowPkr: null, feeHighPkr: null },
  { id: 'naran_lulusar_lake', locationId: 'naran', name: 'Lulusar Lake', tags: ['nature', 'relaxation'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'naran_sharan_forest', locationId: 'naran', name: 'Sharan Forest', tags: ['nature', 'trekking', 'relaxation'], visitHours: '1 day', feeLowPkr: null, feeHighPkr: null },
  { id: 'swat_bahrain', locationId: 'swat', name: 'Bahrain', tags: ['nature', 'culture', 'food'], visitHours: '', feeLowPkr: null, feeHighPkr: null },
  { id: 'swat_kundol_lake', locationId: 'swat', name: 'Kundol Lake', tags: ['nature', 'trekking', 'adventure'], visitHours: '4-6', feeLowPkr: null, feeHighPkr: null },
  { id: 'swat_mahodand_lake', locationId: 'swat', name: 'Mahodand Lake', tags: ['nature', 'adventure'], visitHours: '4', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'swat_miandam', locationId: 'swat', name: 'Miandam Valley', tags: ['nature', 'trekking', 'relaxation'], visitHours: '1 day', feeLowPkr: null, feeHighPkr: null },
  { id: 'swat_butkara_stupa', locationId: 'swat', name: 'Butkara Stupa', tags: ['culture'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 100 },
  { id: 'swat_fizagat_park', locationId: 'swat', name: 'Fizagat Park', tags: ['nature', 'relaxation'], visitHours: '1-2', feeLowPkr: null, feeHighPkr: null },
  { id: 'murree_kashmir_point', locationId: 'murree', name: 'Kashmir Point', tags: ['nature', 'relaxation'], visitHours: '1', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'murree_mall_road', locationId: 'murree', name: 'Mall Road, Murree', tags: ['food', 'culture', 'relaxation'], visitHours: '2', feeLowPkr: 0, feeHighPkr: 0 },
  { id: 'murree_bhurban', locationId: 'murree', name: 'Bhurban', tags: ['nature', 'relaxation'], visitHours: '1 day', feeLowPkr: null, feeHighPkr: null },
  { id: 'murree_miranjani_peak', locationId: 'murree', name: 'Miranjani Peak', tags: ['trekking', 'adventure', 'nature'], visitHours: '4-6', feeLowPkr: null, feeHighPkr: null },
  { id: 'murree_nathia_gali', locationId: 'murree', name: 'Nathia Gali', tags: ['nature', 'relaxation', 'trekking'], visitHours: '1 day', feeLowPkr: null, feeHighPkr: null },
  { id: 'murree_patriata_chairlift', locationId: 'murree', name: 'Patriata Chairlift and Cable Car', tags: ['adventure', 'nature'], visitHours: '2', feeLowPkr: 1300, feeHighPkr: 3000 },
  { id: 'chitral_broghil_valley', locationId: 'chitral', name: 'Broghil Valley', tags: ['nature', 'adventure', 'trekking'], visitHours: '', feeLowPkr: null, feeHighPkr: null },
  { id: 'chitral_fort', locationId: 'chitral', name: 'Chitral Fort and Shahi Mosque', tags: ['culture'], visitHours: '1', feeLowPkr: null, feeHighPkr: null },
  { id: 'chitral_garam_chashma', locationId: 'chitral', name: 'Garam Chashma Hot Springs', tags: ['nature', 'relaxation'], visitHours: '2', feeLowPkr: null, feeHighPkr: null },
  { id: 'chitral_kalash_valley', locationId: 'chitral', name: 'Kalash Valleys (Bumburet, Rumbur and Birir)', tags: ['culture', 'nature'], visitHours: '4', feeLowPkr: null, feeHighPkr: null },
  { id: 'chitral_karambar_lake', locationId: 'chitral', name: 'Karambar Lake', tags: ['nature', 'adventure', 'trekking'], visitHours: '', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_jahaz_banda', locationId: 'dir', name: 'Jahaz Banda Meadows', tags: ['nature', 'trekking'], visitHours: '5', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_kala_chashma', locationId: 'dir', name: 'Kala Chashma (Black Spring)', tags: ['nature'], visitHours: '1', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_katora_lake', locationId: 'dir', name: 'Katora Lake', tags: ['nature', 'trekking', 'adventure'], visitHours: '6', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_panjkora_river', locationId: 'dir', name: 'Panjkora River', tags: ['nature', 'relaxation'], visitHours: '2', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_ushirai_dara', locationId: 'dir', name: 'Ushirai Dara Valley', tags: ['nature', 'trekking', 'adventure'], visitHours: '5', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_kalkot_village', locationId: 'dir', name: 'Kalkot Village', tags: ['nature', 'culture'], visitHours: '3', feeLowPkr: null, feeHighPkr: null },
  { id: 'dir_laram_top', locationId: 'dir', name: 'Laram Top', tags: ['nature', 'relaxation'], visitHours: '3', feeLowPkr: null, feeHighPkr: null },
  { id: 'neelum_chitta_katha_lake', locationId: 'neelum', name: 'Chitta Katha Lake', tags: ['nature', 'adventure', 'trekking'], visitHours: '', feeLowPkr: null, feeHighPkr: null },
  { id: 'neelum_keran', locationId: 'neelum', name: 'Keran', tags: ['nature', 'relaxation'], visitHours: '2', feeLowPkr: null, feeHighPkr: null },
  { id: 'neelum_patlian_lake', locationId: 'neelum', name: 'Patlian Lake', tags: ['nature', 'adventure', 'trekking'], visitHours: '8', feeLowPkr: null, feeHighPkr: null },
  { id: 'neelum_taobat', locationId: 'neelum', name: 'Taobat', tags: ['nature', 'culture'], visitHours: '3', feeLowPkr: null, feeHighPkr: null },
  { id: 'neelum_sharda_peeth', locationId: 'neelum', name: 'Sharda Peeth', tags: ['culture'], visitHours: '1', feeLowPkr: 100, feeHighPkr: 200 },
];
