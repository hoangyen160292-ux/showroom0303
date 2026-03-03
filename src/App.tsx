import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Users, 
  User, 
  Building2, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  LayoutDashboard,
  Settings,
  Download,
  Plus,
  Trash2,
  ArrowLeft,
  Lock,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Booking, Department, Guide } from './types';

const TIME_SLOTS = [
  "09:00-10:00", "10:00-11:00", "11:00-12:00",
  "14:00-15:00", "15:00-16:00", "16:00-17:00"
];

export default function App() {
  const [view, setView] = useState<'booking' | 'admin'>('booking');
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('adminToken'));
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [departments, setDepartments] = useState<Department[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    applicant_name: '',
    applicant_dept: '',
    cost_dept: '',
    visitor_unit: '',
    visit_date: '',
    visit_time: '',
    visitor_count: 1,
    accompanying_person: ''
  });

  useEffect(() => {
    fetchData();
  }, [isLoggedIn]);

  const fetchData = async () => {
    try {
      const deptsRes = await fetch('/api/departments');
      setDepartments(await deptsRes.json());
      
      const guidesRes = await fetch('/api/guides');
      setGuides(await guidesRes.json());

      if (isLoggedIn) {
        const bookingsRes = await fetch('/api/bookings', {
          headers: { 'Authorization': localStorage.getItem('adminToken') || '' }
        });
        if (bookingsRes.ok) {
          setBookings(await bookingsRes.json());
        } else if (bookingsRes.status === 401) {
          handleLogout();
        }
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('adminToken', data.token);
        setIsLoggedIn(true);
        setLoginForm({ username: '', password: '' });
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setIsLoggedIn(false);
    setView('booking');
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: `预约成功！已为您分配讲解员：${data.guide}` });
        setFormData({
          applicant_name: '',
          applicant_dept: '',
          cost_dept: '',
          visitor_unit: '',
          visit_date: '',
          visit_time: '',
          visitor_count: 1,
          accompanying_person: ''
        });
        if (isLoggedIn) fetchData();
      } else {
        setMessage({ type: 'error', text: data.error || '预约失败' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: '网络错误，请稍后再试' });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const token = localStorage.getItem('adminToken');
    window.location.href = `/api/export?token=${token}`;
  };

  const addDept = async (name: string) => {
    if (!name) return;
    await fetch('/api/departments', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': localStorage.getItem('adminToken') || ''
      },
      body: JSON.stringify({ name })
    });
    fetchData();
  };

  const deleteDept = async (id: number) => {
    await fetch(`/api/departments/${id}`, { 
      method: 'DELETE',
      headers: { 'Authorization': localStorage.getItem('adminToken') || '' }
    });
    fetchData();
  };

  const addGuide = async (name: string, dept: string) => {
    if (!name || !dept) return;
    await fetch('/api/guides', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': localStorage.getItem('adminToken') || ''
      },
      body: JSON.stringify({ name, department: dept })
    });
    fetchData();
  };

  const deleteGuide = async (id: number) => {
    await fetch(`/api/guides/${id}`, { 
      method: 'DELETE',
      headers: { 'Authorization': localStorage.getItem('adminToken') || '' }
    });
    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">企业展厅预约系统</h1>
            <p className="text-xs text-slate-500 uppercase tracking-wider">Enterprise Showroom Booking</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isLoggedIn && (
            <button 
              onClick={handleLogout}
              className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <LogOut size={18} /> 退出登录
            </button>
          )}
          <button 
            onClick={() => setView(view === 'booking' ? 'admin' : 'booking')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-600 font-medium"
          >
            {view === 'booking' ? (
              <><LayoutDashboard size={18} /> 管理后台</>
            ) : (
              <><ArrowLeft size={18} /> 返回预约</>
            )}
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {view === 'booking' ? (
            <motion.div 
              key="booking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid md:grid-cols-5 gap-8"
            >
              {/* Left Side: Info */}
              <div className="md:col-span-2 space-y-6">
                <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200">
                  <h2 className="text-3xl font-bold mb-4">欢迎预约<br/>企业展厅</h2>
                  <p className="text-indigo-100 mb-8">请填写右侧表单完成参观预约。系统将自动为您检测时间冲突并分配讲解员。</p>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"><Clock size={16} /></div>
                      <span className="text-sm">开放时间: 09:00 - 17:00</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"><AlertCircle size={16} /></div>
                      <span className="text-sm">咨询电话: 88186550</span>
                    </div>
                  </div>
                </div>

                {message && (
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={`p-6 rounded-2xl flex items-start gap-4 ${
                      message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}
                  >
                    {message.type === 'success' ? <CheckCircle2 className="shrink-0" /> : <AlertCircle className="shrink-0" />}
                    <p className="font-medium">{message.text}</p>
                  </motion.div>
                )}
              </div>

              {/* Right Side: Form */}
              <div className="md:col-span-3 bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                <form onSubmit={handleBooking} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 flex items-center gap-2"><User size={14}/> 申请人</label>
                      <input 
                        required
                        type="text" 
                        className="input-field" 
                        placeholder="请输入姓名"
                        value={formData.applicant_name}
                        onChange={e => setFormData({...formData, applicant_name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 flex items-center gap-2"><Users size={14}/> 参观人数</label>
                      <input 
                        required
                        type="number" 
                        min="1"
                        className="input-field" 
                        value={formData.visitor_count}
                        onChange={e => setFormData({...formData, visitor_count: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">申请部门</label>
                      <select 
                        required
                        className="input-field"
                        value={formData.applicant_dept}
                        onChange={e => setFormData({...formData, applicant_dept: e.target.value})}
                      >
                        <option value="">请选择部门</option>
                        {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">费用归属部门</label>
                      <select 
                        required
                        className="input-field"
                        value={formData.cost_dept}
                        onChange={e => setFormData({...formData, cost_dept: e.target.value})}
                      >
                        <option value="">请选择部门</option>
                        {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 flex items-center gap-2"><CalendarIcon size={14}/> 参观日期</label>
                      <input 
                        required
                        type="date" 
                        className="input-field"
                        value={formData.visit_date}
                        onChange={e => setFormData({...formData, visit_date: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 flex items-center gap-2"><Clock size={14}/> 参观时段</label>
                      <select 
                        required
                        className="input-field"
                        value={formData.visit_time}
                        onChange={e => setFormData({...formData, visit_time: e.target.value})}
                      >
                        <option value="">请选择时段</option>
                        {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">来访单位</label>
                    <input 
                      required
                      type="text" 
                      className="input-field" 
                      placeholder="请输入来访单位名称"
                      value={formData.visitor_unit}
                      onChange={e => setFormData({...formData, visitor_unit: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">陪同人员</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="如有陪同人员请填写"
                      value={formData.accompanying_person}
                      onChange={e => setFormData({...formData, accompanying_person: e.target.value})}
                    />
                  </div>

                  <button 
                    disabled={loading}
                    type="submit" 
                    className="btn-primary w-full py-4 text-lg shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                  >
                    {loading ? '提交中...' : <><CheckCircle2 size={20}/> 立即预约</>}
                  </button>
                </form>
              </div>
            </motion.div>
          ) : !isLoggedIn ? (
            <motion.div 
              key="login"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto mt-20 bg-white rounded-3xl p-8 shadow-xl border border-slate-200"
            >
              <div className="flex flex-col items-center mb-8">
                <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-4">
                  <Lock size={32} />
                </div>
                <h2 className="text-2xl font-bold">管理员登录</h2>
                <p className="text-slate-500 text-sm">请输入账号和密码访问后台</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">账号</label>
                  <input 
                    required
                    type="text" 
                    className="input-field"
                    value={loginForm.username}
                    onChange={e => setLoginForm({...loginForm, username: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">密码</label>
                  <input 
                    required
                    type="password" 
                    className="input-field"
                    value={loginForm.password}
                    onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                  />
                </div>
                <button 
                  disabled={loading}
                  type="submit" 
                  className="btn-primary w-full py-3 mt-4"
                >
                  {loading ? '登录中...' : '登录'}
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.div 
              key="admin"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {/* Admin Header */}
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-bold">管理控制台</h2>
                  <p className="text-slate-500">查看预约记录及管理系统配置</p>
                </div>
                <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
                  <Download size={18} /> 导出月度报表
                </button>
              </div>

              {/* Stats & Management Tabs */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Bookings List */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <h3 className="font-bold flex items-center gap-2"><CalendarIcon size={18}/> 预约记录</h3>
                    <span className="text-xs font-mono bg-slate-200 px-2 py-1 rounded uppercase">Total: {bookings.length}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-xs uppercase tracking-wider text-slate-400 border-b border-slate-100">
                          <th className="px-6 py-4 font-semibold">申请人/来访单位</th>
                          <th className="px-6 py-4 font-semibold">日期时段</th>
                          <th className="px-6 py-4 font-semibold">部门</th>
                          <th className="px-6 py-4 font-semibold">讲解员</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {bookings.map(b => (
                          <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-medium">{b.applicant_name}</div>
                              <div className="text-xs text-indigo-600 truncate max-w-[150px]">{b.visitor_unit}</div>
                              <div className="text-xs text-slate-400">{b.visitor_count}人</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm">{b.visit_date}</div>
                              <div className="text-xs text-indigo-600 font-medium">{b.visit_time}</div>
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600">{b.applicant_dept}</td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs font-medium">
                                {b.guide_name}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Management Sidebar */}
                <div className="space-y-8">
                  {/* Guides Management */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2"><User size={18}/> 讲解员管理</h3>
                    <div className="space-y-3 mb-6">
                      {guides.map(g => (
                        <div key={g.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                          <div>
                            <div className="font-medium text-sm">{g.name}</div>
                            <div className="text-xs text-slate-400">{g.department}</div>
                          </div>
                          <button onClick={() => deleteGuide(g.id)} className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const target = e.target as any;
                      addGuide(target.name.value, target.dept.value);
                      target.reset();
                    }} className="space-y-2">
                      <input name="name" placeholder="姓名" className="input-field text-sm" required />
                      <select name="dept" className="input-field text-sm" required>
                        <option value="">选择部门</option>
                        {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                      </select>
                      <button type="submit" className="btn-primary w-full text-sm py-2 flex items-center justify-center gap-2">
                        <Plus size={14}/> 添加讲解员
                      </button>
                    </form>
                  </div>

                  {/* Departments Management */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Settings size={18}/> 部门管理</h3>
                    <div className="max-h-48 overflow-y-auto space-y-2 mb-4 pr-2">
                      {departments.map(d => (
                        <div key={d.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg text-sm">
                          <span className="truncate">{d.name}</span>
                          <button onClick={() => deleteDept(d.id)} className="text-rose-500 hover:bg-rose-50 p-1 rounded transition-colors">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const target = e.target as any;
                      addDept(target.name.value);
                      target.reset();
                    }} className="flex gap-2">
                      <input name="name" placeholder="新部门名称" className="input-field text-sm" required />
                      <button type="submit" className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700">
                        <Plus size={18}/>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
