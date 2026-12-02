import { initRelated } from '@/components/related/related';
import { initLayout } from '@/core/layout';
import { pageId } from '@/utils/query-param';
import { initViewer } from './sections/viewer/viewer';

initLayout();
void initViewer();
initRelated('model3d', pageId());
