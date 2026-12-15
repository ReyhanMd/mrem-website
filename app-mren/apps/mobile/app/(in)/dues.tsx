import { Stack } from 'expo-router';
import { Screen } from '@mren/ui';
import { FeesView } from '../../src/FeesView';

export default function Dues() {
  return <Screen><Stack.Screen options={{ title: 'Fees and dues' }} /><FeesView /></Screen>;
}
