import { CLIP_TYPES, Clip } from '@shared/clips.types';
import { ClipsListResponse, ClipsListTypeParams } from '@shared/endpoints/clips.types';

import { defineEndpoint } from '../../utils/define-endpoint';
import { getClipsDB } from '../../config/database';

function getClipTimestampMs(clip: Clip): number {
  if (typeof clip.timestamp === 'number' && Number.isFinite(clip.timestamp)) {
    return clip.timestamp;
  }
  const parsed = Date.parse(clip.created_at);
  return Number.isNaN(parsed) ? 0 : parsed;
}

defineEndpoint<void, void, ClipsListResponse, ClipsListTypeParams>({
  method: 'GET',
  path: '/clips',
  callback: async (req, res) => {
    try {
      const db = getClipsDB();
      const allClips = db?.data?.clips ?? [];
      if (allClips.length === 0) throw new Error('No clips present');

      const type: CLIP_TYPES | undefined = req.query.type;

      const filteredClips = type ? allClips.filter((clip) => clip.type === type) : allClips;

      const sortedClips = [...filteredClips].sort(
        (a, b) => getClipTimestampMs(b) - getClipTimestampMs(a),
      );

      res.status(200).json({ clips: sortedClips });
    } catch (err) {
      res.status(500).json({ clips: null, text: err });
    }
  },
});
