import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { requireStaff } from '@/lib/admin';
import { addStaff, removeStaff } from '../../actions';
import AddStaffForm from './AddStaffForm';
import RemoveStaffButton from './RemoveStaffButton';

export const dynamic = 'force-dynamic';

export default async function AdminStaffPage() {
  const session = await requireStaff();
  const staff = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.createdAt));

  return (
    <div>
      <div className="bg-white border-b border-gray-200">
        <div className="px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Staff</h1>
          <p className="text-gray-500 text-sm mt-1">
            StartupHR Africa team members with admin access
          </p>
        </div>
      </div>

      <div className="px-8 py-8 grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        {/* Staff list */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">
              Team ({staff.length} member{staff.length !== 1 ? 's' : ''})
            </h2>
          </div>
          <div className="divide-y divide-gray-50">
            {staff.map((member) => (
              <div key={member.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-brand font-semibold text-sm">
                      {member.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">
                      {member.name}
                      {member.id === session.user.id && (
                        <span className="ml-2 text-xs font-normal text-gray-400">(you)</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <p className="text-xs text-gray-400 hidden sm:block">
                    Added{' '}
                    {member.createdAt.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                  {member.id !== session.user.id && (
                    <RemoveStaffButton
                      userId={member.id}
                      name={member.name}
                      action={removeStaff}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add staff */}
        <AddStaffForm action={addStaff} />
      </div>
    </div>
  );
}
