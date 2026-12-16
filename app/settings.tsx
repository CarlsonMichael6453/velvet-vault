import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FEEDBACK_EMAIL } from '@/src/config';
import { Card, Display, GhostButton, LegalLine, Muted, Screen } from '@/src/components/ui';
import { RESPONSIBLE } from '@/src/content/copy';
import { formatUsd, plural, todayKey } from '@/src/lib/format';
import { useGame } from '@/src/store/gameStore';
import { activeSpendLimit, spentThisMonth, waitingSpendLimit } from '@/src/store/logic';
import { useTheme } from '@/src/theme/useTheme';

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const settings = useGame((state) => state.save.settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [restoreNote, setRestoreNote] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  function toggle(key: 'sound' | 'music' | 'haptics' | 'reducedMotion' | 'skipAnimations') {
    useGame.getState().updateSettings({ [key]: !settings[key] });
  }

  return (
    <Screen scroll bottomInset back>
      <View style={styles.header}>
        <Display>Settings</Display>
      </View>
      <Card>
        <Row label="Sound effects" value={settings.sound} onPress={() => toggle('sound')} />
        <Row label="Music" value={settings.music} onPress={() => toggle('music')} />
        <Row label="Haptics" value={settings.haptics} onPress={() => toggle('haptics')} />
        <Row label="Reduce motion" value={settings.reducedMotion} onPress={() => toggle('reducedMotion')} />
        <Row label="Skip animations" value={settings.skipAnimations} onPress={() => toggle('skipAnimations')} />
      </Card>
      <Muted>Skip animations finishes long wins, purchases, and reveals immediately. You can also tap those moments to skip them.</Muted>
      <Text style={[styles.section, { color: theme.colors.gold }]}>Play responsibly</Text>
      {RESPONSIBLE.map((line) => (
        <Text key={line} style={[styles.line, { color: theme.colors.text }]}>{line}</Text>
      ))}
      <SpendLimitCard />
      <Muted>Velvet Vault is simulated gambling for ages 18 and older. Apple rates apps with frequent simulated gambling 18+. Coins have no cash value.</Muted>
      <View style={{ marginTop: 12, gap: 8 }}>
        {FEEDBACK_EMAIL ? <GhostButton label="Send feedback" onPress={() => router.push('/feedback')} /> : null}
        <GhostButton label="Read the full notice" onPress={() => router.push('/legal')} />
      </View>
      <Text style={[styles.section, { color: theme.colors.gold }]}>This device</Text>
      <Muted>A copy stays on this device. Cloud save is optional and does not make coins cashable.</Muted>
      <View style={{ marginTop: 8, gap: 8 }}>
        <GhostButton label="Cloud save" onPress={() => router.push('/account')} />
        <GhostButton
          label={restoring ? 'Checking the store…' : 'Restore purchases'}
          onPress={() => {
            if (restoring) return;
            setRestoring(true);
            void useGame.getState().restorePurchases().then((result) => {
              setRestoreNote(result.message);
              setRestoring(false);
            });
          }}
        />
      </View>
      {restoreNote ? <Text style={{ color: theme.colors.accent2, fontFamily: 'Outfit_500Medium', marginTop: 8 }}>{restoreNote}</Text> : null}
      {confirmReset ? (
        <View style={{ gap: 8, marginTop: 10 }}>
          <Text style={{ color: theme.colors.danger, fontFamily: 'Outfit_600SemiBold' }}>Reset the vault? Coins, level, and themes go back to the welcome gift.</Text>
          <GhostButton
            label="Yes, reset progress"
            onPress={() => {
              useGame.getState().resetProgress();
              setConfirmReset(false);
            }}
          />
          <GhostButton label="Cancel" onPress={() => setConfirmReset(false)} />
        </View>
      ) : (
        <View style={{ marginTop: 10 }}>
          <GhostButton label="Reset progress" onPress={() => setConfirmReset(true)} />
        </View>
      )}
      <Text style={[styles.version, { color: theme.colors.muted }]}>Velvet Vault 1.0.0 · mock store</Text>
      <LegalLine />
    </Screen>
  );
}

const LIMIT_CHOICES: { label: string; value: number | null }[] = [
  { label: 'No limit', value: null },
  { label: '$10', value: 10 },
  { label: '$25', value: 25 },
  { label: '$50', value: 50 },
  { label: '$100', value: 100 },
  { label: 'No purchases', value: 0 },
];

function SpendLimitCard() {
  const theme = useTheme();
  const save = useGame((state) => state.save);
  const now = Date.now();
  const limit = activeSpendLimit(save, now);
  const waiting = waitingSpendLimit(save, now);
  const spent = spentThisMonth(save, todayKey());
  const hoursLeft = waiting ? Math.max(1, Math.ceil((waiting.activeAt - now) / 3_600_000)) : 0;
  return (
    <Card>
      <Text style={{ color: theme.colors.text, fontFamily: 'Outfit_600SemiBold', fontSize: 16 }}>Monthly spending limit</Text>
      <Text style={{ color: theme.colors.gold, fontFamily: 'Outfit_500Medium', fontSize: 14, marginTop: 4 }}>
        {limit === null ? 'No limit' : limit === 0 ? 'Purchases are off' : `${formatUsd(limit)} a month`} · {formatUsd(spent)} spent this month
      </Text>
      {waiting ? (
        <Muted>
          {waiting.limit === null ? 'The limit comes off' : waiting.limit === 0 ? 'Purchases turn off' : `The limit moves to ${formatUsd(waiting.limit)}`} in about {plural(hoursLeft, 'hour')}.
        </Muted>
      ) : null}
      <View style={styles.chips}>
        {LIMIT_CHOICES.map((choice) => {
          const on = choice.value === limit;
          return (
            <Pressable
              key={choice.label}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => useGame.getState().setSpendLimit(choice.value)}
              style={[styles.chip, { borderColor: on ? theme.colors.gold : theme.colors.cardBorder, backgroundColor: on ? theme.colors.card : 'transparent' }]}
            >
              <Text style={{ color: on ? theme.colors.gold : theme.colors.text, fontFamily: 'Outfit_600SemiBold', fontSize: 13 }}>{choice.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Muted>Covers every purchase in the app at its list price. Lowering the limit works at once. Raising or removing it waits 24 hours. Tap your current limit to cancel a waiting change.</Muted>
    </Card>
  );
}

function Row({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={{ color: theme.colors.text, fontFamily: 'Outfit_500Medium', fontSize: 16 }}>{label}</Text>
      <View style={[styles.switch, { backgroundColor: value ? theme.colors.gold : 'rgba(255,255,255,0.12)' }]}>
        <View style={[styles.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  switch: { width: 52, height: 30, borderRadius: 16, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#1a120c' },
  section: { fontFamily: 'Cinzel_700Bold', fontSize: 18, marginTop: 18, marginBottom: 8 },
  line: { fontFamily: 'Outfit_400Regular', fontSize: 14, lineHeight: 20, marginBottom: 8 },
  version: { fontFamily: 'Outfit_400Regular', fontSize: 12, marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
});
