import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';

export function Stat({ label, value }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">{label}</Text>
      <Text size="xl" weight="semibold" hasTabularNumbers>{value}</Text>
    </VStack>
  );
}
