// The destination photos, keyed by destination id. Static
// require() calls must be literal, so this is a map, not a
// function that builds a path. The setup cards, the plan stop
// cards and the stop detail screen all read it, so a place always
// shows the same photo everywhere.
//
// The photos already live in assets/images: the Hunza Valley
// photo is the login background, the Saiful Muluk photo is the
// signup background, and the other seven were sourced for setup
// step 3 from Wikimedia Commons (see the destination-*.md notes
// next to them).
import type { DestinationId } from '../types/trip-setup';

export const DESTINATION_PHOTOS: Record<DestinationId, number> = {
  hunza: require('../../assets/images/login-background.jpg'),
  skardu: require('../../assets/images/destination-skardu.jpg'),
  gilgit: require('../../assets/images/destination-gilgit.jpg'),
  naran: require('../../assets/images/signup-background.jpg'),
  swat: require('../../assets/images/destination-swat.jpg'),
  murree: require('../../assets/images/destination-murree.jpg'),
  chitral: require('../../assets/images/destination-chitral.jpg'),
  dir: require('../../assets/images/destination-dir.jpg'),
  neelum: require('../../assets/images/destination-neelum.jpg'),
};
