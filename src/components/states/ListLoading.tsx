// Loading state for the list (S15, first card): still grey tiles and one line of words. No spinner.
// T09 or T12 mounts it while the data is on its way.
import { states } from '../../copy/pages';
import { SkeletonTile } from '../ui';
import './states.css';

export default function ListLoading({ count = 6 }: { count?: number }) {
  return (
    <div class="state-loading" data-state="loading">
      <p class="state-loading-text" role="status">
        {states.listLoading}
      </p>
      <div class="state-skeletons">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonTile key={i} />
        ))}
      </div>
    </div>
  );
}
