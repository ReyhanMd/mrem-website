import { EmptyState, Screen } from '@mren/ui';

export const soon = (title: string, sprint: number) => function Soon() {
  return <Screen><EmptyState title={`${title} is not built yet`} hint={`Planned for Sprint ${sprint}.`} /></Screen>;
};
