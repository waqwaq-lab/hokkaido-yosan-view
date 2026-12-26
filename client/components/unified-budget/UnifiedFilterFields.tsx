'use client';

/**
 * 統合ビューの絞り込み入力欄。
 * 上段は `/mof-sankey` の FilterFields と同じ（会計・所管・名前。表示オプションはギアの UnifiedSettings へ移した）、
 * 下段は `/sankey-svg` から移植した事業・支出先単位の絞り込み（事業名・予算額・支出額・再委託・支出先名・政策評価スコア）。
 * 2026-12-26 北海道版: 資料が款・項までなので、事業・支出先・評価の欄を外し、所管を款に変え、企業会計を足した。
 * 判定は app/lib/unified-budget/transform.ts の applyFilter（純関数）。ここは入力欄だけ。
 */

import { UNIFIED_FILTER_DEFAULT, type UnifiedViewFilter } from '@/types/unified-budget-view';
import type { UnifiedAccountType } from '@/types/unified-budget';
import { Button } from '@/components/ui/button';
import { MultiSelectDropdown } from '@/components/filters/MultiSelectDropdown';


const ACCOUNT_OPTIONS: Array<{ value: UnifiedAccountType; label: string }> = [
  { value: 'general', label: '一般会計' },
  { value: 'special', label: '特別会計' },
  { value: 'enterprise', label: '企業会計' },
];

const INPUT_CLASS =
  'h-7 w-full rounded-md border border-mirai-border bg-card px-2 text-xs text-mirai-text placeholder:text-mirai-text-placeholder transition-colors focus-visible:border-primary';

export function UnifiedFilterFields({
  filter,
  onFilterChange,
  ministryOptions,
}: {
  filter: UnifiedViewFilter;
  onFilterChange: (next: UnifiedViewFilter) => void;
  ministryOptions: string[];
}) {
  const set = (patch: Partial<UnifiedViewFilter>) => onFilterChange({ ...filter, ...patch });
  const toggleAccount = (value: UnifiedAccountType) =>
    set({ accountTypes: filter.accountTypes.includes(value) ? filter.accountTypes.filter(a => a !== value) : [...filter.accountTypes, value] });

  return (
    <div className="flex flex-col gap-3 p-3 text-xs text-mirai-text-subtle">
      {/* 「非事業支出・未突合のノードを出す」「国債整理基金特会・交付税特会を含める」は表示設定（ギア）へ移した */}
      <div>
        <div className="mb-1 font-medium">会計</div>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {ACCOUNT_OPTIONS.map(({ value, label }) => (
            <label key={value} className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={filter.accountTypes.includes(value)} onChange={() => toggleAccount(value)} className="h-3.5 w-3.5 cursor-pointer accent-primary" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 font-medium">歳出の款</div>
        {/* 評価一覧・バブルチャートと同じドロップダウン。チェックボックスの一覧を並べると 40 件近くで縦スクロールが要り、
            まとめて外す手段も無かった。ドロップダウンは「すべて解除」と × のクリアを持つ */}
        <div className="flex">
          <MultiSelectDropdown
            options={ministryOptions}
            selected={filter.ministries}
            onChange={ministries => set({ ministries })}
            allLabel="款"
            placeholder="款：すべて"
            placeholderTone="strong"
            minWidth={0}
            triggerClassName="h-7 w-full border-mirai-border text-xs"
          />
        </div>
      </div>
      <div>
        <div className="mb-1 font-medium">名前</div>
        <input
          type="text"
          value={filter.nameQuery}
          onChange={e => set({ nameQuery: e.target.value })}
          placeholder="歳入・会計・款・項の名前…"
          aria-label="名前で絞り込み"
          className={INPUT_CLASS}
        />
        <p className="mt-1 text-[11px] leading-relaxed text-mirai-text-muted">名前で絞ると、当てはまる項目と、それにつながる項目を残します。左の列（歳入・会計・款）の額は、全体のまま変わりません。</p>
      </div>

      <Button variant="link" onClick={() => onFilterChange(UNIFIED_FILTER_DEFAULT)} className="self-start text-[11px] font-medium">
        絞り込みを既定に戻す
      </Button>
    </div>
  );
}
