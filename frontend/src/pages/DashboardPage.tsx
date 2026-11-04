import { TasksWidget } from '../components/TasksWidget';
import AccountWidget from '../components/AccountWidget';
import SystemHealthWidget from '../components/SystemHealthWidget';
import DbStatusWidget from '../components/DbStatusWidget';
import { ApiStatusWidget } from '../components/ApiStatusWidget';

/**
 * DashboardPage — Main dashboard page.
 *
 * Renders a widget grid: assigned tasks (spans two columns on xl),
 * account, system health, database status, and API status.
 * Meant to be wrapped by DashboardLayout (via children prop or Outlet).
 */
export function DashboardPage() {
  return (
    <div className="widget-grid">
      <div className="widget-span-2">
        <TasksWidget />
      </div>
      <AccountWidget />
      <SystemHealthWidget />
      <DbStatusWidget />
      <ApiStatusWidget />
    </div>
  );
}