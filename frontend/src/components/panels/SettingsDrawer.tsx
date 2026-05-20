import GlassCard from "../ui/GlassCard";

export default function SettingsDrawer() {
  return (
    <GlassCard className="p-3">
      <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">
        SETTINGS
      </div>

      <div className="mt-3 text-xs text-[color:var(--color-text-dim)]">
        Activation phrase: "Bablu legu" · Deactivation phrase: "paduko inka"
      </div>
    </GlassCard>
  );
}
