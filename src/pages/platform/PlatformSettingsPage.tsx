import { PageContainer } from '../../components/layout/PageContainer';
import { PasswordSection, ProfileSection } from '../school-admin/settings/AccountSections';
import { AppearanceSection } from '../school-admin/settings/AppearanceSection';

export default function PlatformSettingsPage() {
  return <PageContainer title="Settings" description="Your own account on AkuClass."><ProfileSection /><PasswordSection /><AppearanceSection /></PageContainer>;
}
