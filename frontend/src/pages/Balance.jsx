import Layout from '../components/Layout'
import SidebarBalance from '../components/SidebarBalance'
import TransactionAnalytics from '../components/TransactionAnalytics'
import { useAuth } from '../context/AuthContext'

const Balance = () => {
  const { user } = useAuth()

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8 animate-fadeIn">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
              Financial Balance & Analytics
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Detailed breakdown of your accounts and spending trends.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Main Analytics Area */}
          <div className="lg:col-span-3">
            <TransactionAnalytics />
          </div>

          {/* Sidebar Area */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <SidebarBalance user={user} />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default Balance
