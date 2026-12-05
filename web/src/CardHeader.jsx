import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {Text, Heading} from '@astryxdesign/core/Text';

// A card with its icon, heading and optional supporting line: shared by the plan sections and the cabinet panels.
export function CardWithHeader({title, sub, icon, badge, children}) {
  return (
    <Card><VStack gap={3}>
      <VStack gap={1}>
        <HStack gap={2} align="center">{icon && <Icon icon={icon} size="md" />}<Heading level={3}>{title}</Heading>{badge}</HStack>
        {sub && <Text type="supporting" color="secondary">{sub}</Text>}
      </VStack>
      {children}
    </VStack></Card>
  );
}
