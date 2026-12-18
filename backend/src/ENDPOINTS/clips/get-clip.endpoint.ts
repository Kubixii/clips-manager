import { ClipRequestPathParams, ClipResponse } from '@shared/endpoints/clips.types';

import { defineEndpoint } from '../../utils/define-endpoint';
import { getClip } from '../../config/database';

defineEndpoint<ClipRequestPathParams, ClipResponse>({
  method: 'GET',
  path: '/clips/:hash',
  callback: async (req, res) => {
    try {
      const hash = req.params.hash;
      if (!hash) throw Error('No required parameter: hash');

      const clip = getClip(hash);
      if (!clip) throw Error(`No clip with hash :${hash}`);

      res.status(200).json({ clip });
    } catch (err) {
      res.status(500).json({ clip: null, text: err });
    }
  },
});
