'use client';

import { useState, useEffect } from 'react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      try {
        const response = await fetch('/api/admin/stats', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        setStats(result.data);
      } catch (error) {
        console.error('获取统计数据失败:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return <div className="p-8 text-center">加载中...</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">仪表盘</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="总用户数" value={stats?.stats?.totalUsers || 0} icon="👥" color="bg-blue-500" />
        <StatCard title="总生成数" value={stats?.stats?.totalGenerations || 0} icon="🎨" color="bg-green-500" />
        <StatCard title="总文件数" value={stats?.stats?.totalFiles || 0} icon="📁" color="bg-yellow-500" />
        <StatCard title="总日志数" value={stats?.stats?.totalLogs || 0} icon="📝" color="bg-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">最近用户</h2>
          {stats?.recent?.users?.length > 0 ? (
            <ul className="space-y-3">
              {stats.recent.users.map((user: any) => (
                <li key={user.id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="font-medium">{user.username}</p>
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs ${user.role === 'ADMIN' ? 'bg-red-100 text-red-800' : 'bg-gray-100'}`}>
                    {user.role}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">暂无数据</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">最近生成记录</h2>
          {stats?.recent?.generations?.length > 0 ? (
            <ul className="space-y-3">
              {stats.recent.generations.map((gen: any) => (
                <li key={gen.id} className="py-2 border-b">
                  <p className="text-sm truncate">{gen.prompt}</p>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{gen.user?.username}</span>
                    <span className={`px-2 py-0.5 rounded ${
                      gen.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      gen.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {gen.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">暂无数据</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">最近上传文件</h2>
          {stats?.recent?.files?.length > 0 ? (
            <ul className="space-y-3">
              {stats.recent.files.map((file: any) => (
                <li key={file.id} className="py-2 border-b">
                  <p className="text-sm truncate">{file.originalName}</p>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{file.user?.username}</span>
                    <span>{(file.size / 1024).toFixed(1)} KB</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">暂无数据</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string; value: number; icon: string; color: string }) {
  return (
    <div className="bg-white rounded-xl shadow p-6 flex items-center">
      <div className={`${color} text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl mr-4`}>
        {icon}
      </div>
      <div>
        <p className="text-gray-600 text-sm">{title}</p>
        <p className="text-3xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
}
