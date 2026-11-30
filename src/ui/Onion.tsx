import { useImageUrls } from '../state/images';

interface Props {
  /** Frames before the insertion point, nearest last. */
  ids: string[];
  opacity: number;
  /** Higher values fade older layers faster. */
  falloff?: number;
  difference: boolean;
}

export function Onion({ ids, opacity, falloff = 1, difference }: Props) {
  const urls = useImageUrls(ids, 'image');
  return (
    <div class={`onion${difference ? ' difference' : ''}`}>
      {urls.map((url, i) => {
        if (!url) return null;
        const distance = urls.length - i;
        const layer = opacity / (distance ** Math.max(0.5, falloff));
        return <img key={`${ids[i]}-${i}`} src={url} alt="" style={{ opacity: Math.min(1, layer) }} />;
      })}
    </div>
  );
}
