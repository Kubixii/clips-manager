import { JOB_STATUS, JobsQueryParams, JobsResponse } from '@shared/endpoints/jobs.types';

import { defineEndpoint } from '../../utils/define-endpoint';
import { getJobsDB } from '../../config/database';

defineEndpoint<void, JobsResponse, void, JobsQueryParams>({
  method: 'GET',
  path: '/jobs',
  callback: (req, res) => {
    try {
      const jobs = getJobsDB();
      if (!jobs || jobs?.length === 0) throw Error('No jobs present');

      const status: JOB_STATUS = req.query.status;

      const responseData = jobs.data?.jobs.filter((job) => job.status === status);

      res.status(200).json({ jobs: responseData });
    } catch (err) {
      res.status(500).json({ jobs: null, text: err });
    }
  },
});
