import { Icon } from '@/components/ui/Icon';

/**
 * The three constitution-derived rules shown to a share-link recipient:
 * no downloads, read-only, time-bound. These are true of every grant by
 * construction (Constitution Rules 2, 4, 8) — not claims specific to this
 * share link — so the copy is static, not data-driven.
 */
export default function AccessRulesPanel() {
  return (
    <div className="lv-rules">
      <div className="lv-rule">
        <Icon name="Lock" size="sm" aria-hidden />
        <div>
          <b>No downloads.</b>
          <span>This page cannot be saved as a file.</span>
        </div>
      </div>
      <div className="lv-rule">
        <Icon name="Eye" size="sm" aria-hidden />
        <div>
          <b>Read-only.</b>
          <span>You cannot change the tenant&apos;s records from here.</span>
        </div>
      </div>
      <div className="lv-rule">
        <Icon name="Clock" size="sm" aria-hidden />
        <div>
          <b>Time-bound.</b>
          <span>When this link expires — or the tenant revokes it — access ends immediately.</span>
        </div>
      </div>
    </div>
  );
}
