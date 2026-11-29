import { useImageUrls } from '../state/images';

interface Props {
  /** Frames before the insertion point, nearest last. */
  ids: string[];
  opacity: number;
  difference: boolean;
}

export function Onion({ ids, opacity, difference }: Props) {
  const urls = useImageUrls(ids, 'image');
  return (
    <div class={`onion${difference ? ' difference' : ''}`}>
      {urls.map((url, i) => {
        if (!url) return null;
        const distance = urls.length - i;
        return <img key={`${ids[i]}-${i}`} src={url} alt="" style={{ opacity: opacity / distance }} />;
      })}
    </div>
  );
}
