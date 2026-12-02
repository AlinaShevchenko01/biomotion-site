import { initRelated } from '@/components/related/related';
import { initLayout } from '@/core/layout';
import { getAtlas } from '@/services/atlas.service';
import { pageId, setItemTitle } from '@/utils/query-param';
import { runAtlas, showAtlasError } from './sections/player/player';

initLayout();

async function start(): Promise<void> {
  const atlas = await getAtlas(pageId());
  if (!atlas) return showAtlasError();
  setItemTitle(`${atlas.title} — атлас BioMotion`);
  runAtlas(atlas);
  initRelated('atlas', atlas.id);
}

void start();
