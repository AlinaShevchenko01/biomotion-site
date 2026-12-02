import { initLayout } from '@/core/layout';
import { getAtlas } from '@/services/atlas.service';
import { queryParam } from '@/utils/query-param';
import { runAtlas, showAtlasError } from './sections/player/player';

initLayout();

async function start(): Promise<void> {
  const atlas = await getAtlas(queryParam('id') ?? '');
  if (!atlas) return showAtlasError();
  document.title = `${atlas.title} — атлас BioMotion`;
  runAtlas(atlas);
}

void start();
