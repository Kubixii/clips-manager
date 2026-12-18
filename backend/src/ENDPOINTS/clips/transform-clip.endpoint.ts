import {
  ClipTransformRequest,
  ClipTransformResponse,
  ClipTransformType,
} from '@shared/endpoints/clips-transform.types';
import { getClip, getJobsDB } from '../../config/database';

import { ChildProcess } from 'node:child_process';
import { ClipRequestPathParams } from '@shared/endpoints/clips.types';
import { JOB_STATUS } from '@shared/endpoints/jobs.types';
import { Job } from '../../models/models';
import { defineEndpoint } from '../../utils/define-endpoint';
import { generateUUID } from '../../utils/generate-uuid';

defineEndpoint<ClipRequestPathParams, ClipTransformResponse, ClipTransformRequest>({
  method: 'POST',
  path: '/clips/:hash',
  callback: (req, res) => {
    try {
      const file = getClip(req.params?.hash);
      if (!file) throw Error('no such file');

      const uuid = generateUUID();

      let targetFilename = req.body.targetFilename;
      if (targetFilename === '' || !targetFilename)
        targetFilename = `${generateUUID()}_${req.body.filename}`;

      const jobEntry: Job = {
        status: JOB_STATUS.QUEUED,
        uuid,
        pid: null,
        data: {
          ...req.body,
          targetFilename,
        },
      };

      getJobsDB().update(({ jobs }) => jobs.push(jobEntry));
      res.status(200).json({ uuid, text: 'Job created successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ uuid: '', text: err });
    }
  },
});
