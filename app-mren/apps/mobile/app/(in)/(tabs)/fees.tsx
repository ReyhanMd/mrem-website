import { Screen } from '@mren/ui';
import { FeesView } from '../../../src/FeesView';
import { api } from '../../../src/session';
import { useData } from '../../../src/useData';

export default function Fees() {
  const wards = useData('wards', api.wards);
  return <Screen>{wards.data ? <FeesView studentId={wards.data[0]?.id} /> : null}</Screen>;
}
