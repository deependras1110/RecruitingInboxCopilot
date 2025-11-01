import LabelChip from '../LabelChip';

export default function LabelChipExample() {
  return (
    <div className="flex flex-wrap gap-2 p-4">
      <LabelChip label="unreplied" />
      <LabelChip label="replied" />
      <LabelChip label="candidate" />
      <LabelChip label="vendor" />
      <LabelChip label="referral" />
      <LabelChip label="hiring_manager" />
      <LabelChip label="screened" />
      <LabelChip label="needs_human" />
      <LabelChip label="followed_up" />
    </div>
  );
}
