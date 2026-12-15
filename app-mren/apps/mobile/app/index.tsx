import { Redirect, type Href } from 'expo-router';
import { homeTab } from '@mren/core';
import { useSession } from '../src/session';

export default function Index() {
  const { me } = useSession();
  return <Redirect href={(me ? `/${homeTab(me.role)}` : '/sign-in') as Href} />;
}
