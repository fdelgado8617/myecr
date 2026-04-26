import { useState, useEffect, useCallback } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import Meta from '../components/Meta';

const ROLES = [
  { oid: 'STU', title: 'Student' },
  { oid: 'TCH', title: 'Teacher' },
  { oid: 'STF', title: 'Staff' },
  { oid: 'SUB', title: 'Substitute' },
  { oid: 'PAR', title: 'Parent' },
];

const CATEGORIES = [
  { oid: 'FEA', title: 'Featured' },
  { oid: 'PRO', title: 'Productivity' },
  { oid: 'ECR', title: 'ECR Apps' },
  { oid: 'FRM', title: 'Forms' },
  { oid: 'INS', title: 'Instruction' },
  { oid: 'PAR', title: 'Parent Center' },
  { oid: 'OFF', title: 'Offices' },
];

const emptyForm = () => ({
  title: '',
  icon: '',
  priority: false,
  roles: Object.fromEntries(
    ROLES.map(r => [r.oid, { enabled: false, url: '', description: '', categories: [] }])
  ),
});

function cardToForm(card) {
  return {
    title: card.title,
    icon: card.icon || '',
    priority: card.priority || false,
    roles: Object.fromEntries(
      ROLES.map(r => [
        r.oid,
        card.roles[r.oid]
          ? { enabled: true, url: card.roles[r.oid].url || '', description: card.roles[r.oid].description || '', categories: card.roles[r.oid].category || [] }
          : { enabled: false, url: '', description: '', categories: [] },
      ])
    ),
  };
}

function formToCard(form) {
  return {
    title: form.title.trim(),
    icon: form.icon.trim(),
    priority: form.priority,
    roles: Object.fromEntries(
      ROLES
        .filter(r => form.roles[r.oid].enabled)
        .map(r => [r.oid, {
          url: form.roles[r.oid].url.trim(),
          description: form.roles[r.oid].description.trim(),
          category: form.roles[r.oid].categories,
        }])
    ),
  };
}

// ── Admin Login Form ──────────────────────────────────────────────────────────
function AdminLoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const result = await signIn('admin-credentials', { username, password, redirect: false });
    setLoading(false);
    if (result?.error) setError('Invalid username or password.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-200">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Admin Login</h1>
          <p className="text-sm text-gray-500 mt-1">MyECR Admin Panel</p>
        </div>

        {error && (
          <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 text-sm mb-4">{error}</p>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-700 hover:bg-blue-800 text-white rounded-lg px-4 py-2 font-medium text-sm disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Main Admin Panel ──────────────────────────────────────────────────────────
export default function AdminPage() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'admin';

  const [cards, setCards]           = useState([]);
  const [loadingCards, setLoading]  = useState(true);
  const [search, setSearch]         = useState('');

  const [modal, setModal]           = useState(null);
  const [editingTitle, setEditing]  = useState(null);
  const [form, setForm]             = useState(emptyForm());
  const [saving, setSaving]         = useState(false);
  const [formError, setFormError]   = useState('');

  const [deleteTarget, setDelete]   = useState(null);
  const [deleting, setDeleting]     = useState(false);

  const fetchCards = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/cards');
    if (res.ok) setCards(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { if (isAdmin) fetchCards(); }, [isAdmin, fetchCards]);

  // Show login form until we have an admin session
  if (status === 'loading') {
    return <div className="flex items-center justify-center min-h-screen text-gray-400 bg-slate-200">Loading…</div>;
  }
  if (!isAdmin) return <AdminLoginForm />;

  // ── Helpers ──
  const openAdd = () => { setForm(emptyForm()); setEditing(null); setFormError(''); setModal('add'); };
  const openEdit = (card) => { setForm(cardToForm(card)); setEditing(card.title); setFormError(''); setModal('edit'); };
  const closeModal = () => { setModal(null); setFormError(''); };

  const setRole = (oid, key, value) =>
    setForm(f => ({ ...f, roles: { ...f.roles, [oid]: { ...f.roles[oid], [key]: value } } }));

  const toggleCategory = (roleOid, catOid) => {
    const prev = form.roles[roleOid].categories;
    setRole(roleOid, 'categories', prev.includes(catOid) ? prev.filter(c => c !== catOid) : [...prev, catOid]);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { setFormError('Title is required.'); return; }
    setSaving(true);
    setFormError('');
    const isEdit = modal === 'edit';
    const res = await fetch(
      isEdit ? `/api/admin/cards/${encodeURIComponent(editingTitle)}` : '/api/admin/cards',
      {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formToCard(form)),
      }
    );
    setSaving(false);
    if (res.ok) { closeModal(); fetchCards(); }
    else { const b = await res.json(); setFormError(b.error || 'Failed to save.'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await fetch(`/api/admin/cards/${encodeURIComponent(deleteTarget)}`, { method: 'DELETE' });
    setDeleting(false);
    if (res.ok) { setDelete(null); fetchCards(); }
  };

  const filtered = [...cards]
    .filter(c => c.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <>
      <Meta title="Admin" />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin — Cards</h1>
            <p className="text-xs text-gray-400 mt-0.5">Signed in as {session.user.name}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={openAdd}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors"
            >
              + Add Card
            </button>
            <button
              onClick={() => signOut({ redirect: false })}
              className="border border-gray-300 text-gray-600 hover:bg-gray-100 px-4 py-2 rounded-lg font-medium text-sm transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        <input
          type="text"
          placeholder="Search cards…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="bg-white rounded-xl shadow overflow-hidden">
          {loadingCards ? (
            <p className="text-center text-gray-400 py-12">Loading cards…</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Icon</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Title</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Roles</th>
                  <th className="px-4 py-3 text-right font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(card => (
                  <tr key={card.title} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      {card.icon
                        ? <img src={card.icon} alt="" className="h-9 w-9 object-contain rounded" />
                        : <div className="h-9 w-9 rounded bg-gray-200" />}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{card.title}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {Object.keys(card.roles).map(r => (
                          <span key={r} className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">{r}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-3">
                      <button onClick={() => openEdit(card)} className="text-blue-600 hover:text-blue-800 font-medium">Edit</button>
                      <button onClick={() => setDelete(card.title)} className="text-red-500 hover:text-red-700 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loadingCards && filtered.length === 0 && (
            <p className="text-center text-gray-400 py-12">No cards found.</p>
          )}
        </div>
      </div>

      {/* ── Add / Edit Modal ── */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-bold text-gray-900">
                {modal === 'add' ? 'Add New Card' : `Edit: ${editingTitle}`}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-5 flex-1">
              {formError && (
                <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 text-sm">{formError}</p>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Icon URL / Path</label>
                <div className="flex gap-3 items-center">
                  <input
                    type="text"
                    value={form.icon}
                    onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                    placeholder="./icon/Example.webp"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {form.icon && (
                    <img src={form.icon} alt="preview" className="h-10 w-10 object-contain rounded border border-gray-200 shrink-0" />
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.checked }))}
                  className="h-4 w-4 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Priority card</span>
              </label>

              <div>
                <p className="text-sm font-semibold text-gray-700 mb-3">Roles &amp; Categories</p>
                <div className="space-y-3">
                  {ROLES.map(role => (
                    <div key={role.oid} className="border border-gray-200 rounded-xl overflow-hidden">
                      <label className="flex items-center gap-3 px-4 py-3 cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                        <input
                          type="checkbox"
                          checked={form.roles[role.oid].enabled}
                          onChange={e => setRole(role.oid, 'enabled', e.target.checked)}
                          className="h-4 w-4 rounded"
                        />
                        <span className="font-medium text-sm text-gray-800">
                          {role.title}
                          <span className="text-gray-400 ml-1 font-normal">({role.oid})</span>
                        </span>
                      </label>

                      {form.roles[role.oid].enabled && (
                        <div className="px-4 py-4 space-y-3 border-t border-gray-200">
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">URL</label>
                            <input
                              type="text"
                              value={form.roles[role.oid].url}
                              onChange={e => setRole(role.oid, 'url', e.target.value)}
                              placeholder="https://…"
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                            <input
                              type="text"
                              value={form.roles[role.oid].description}
                              onChange={e => setRole(role.oid, 'description', e.target.value)}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2">Categories</p>
                            <div className="flex flex-wrap gap-2">
                              {CATEGORIES.map(cat => (
                                <button
                                  key={cat.oid}
                                  type="button"
                                  onClick={() => toggleCategory(role.oid, cat.oid)}
                                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                                    form.roles[role.oid].categories.includes(cat.oid)
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                                  }`}
                                >
                                  {cat.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
              <button onClick={closeModal} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 text-sm font-medium">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 rounded-lg bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : 'Save Card'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ── */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Delete &ldquo;{deleteTarget}&rdquo;?</h3>
            <p className="text-sm text-gray-500 mb-6">This will permanently remove the card from all roles and cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDelete(null)} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 text-sm font-medium">
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium text-sm hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
