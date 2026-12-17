import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ArrowDown, ArrowUp, ArrowUpRight, BookOpen, Check, Chrome, ExternalLink, Eye, EyeOff, Instagram, LockKeyhole, LogOut, Plus, Sparkles, Trash2, X } from 'lucide-react';
import AIGatewaySettings from '../components/AIGatewaySettings';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/dialog';
import { creatorApi } from '../lib/creatorApi';
import { firebaseAuth, firebaseConfigured, googleProvider } from '../lib/firebase';
import { supabaseConfigured } from '../lib/supabase';

type Kind = 'Product' | 'Free' | 'Service' | 'Content';
type HubItem = { id: string; title: string; description: string; price: string; image: string; url: string; type: Kind; hidden: boolean; featured: boolean; clicks: number; order?: number };
type Question = { id: string; name: string; email: string; question: string; created_at: string };
type Draft = Omit<HubItem, 'id' | 'clicks' | 'order'>;
const OWNER = 'bbsabhinaywork@gmail.com';
const kinds: Kind[] = ['Product', 'Free', 'Service', 'Content'];
const filters = ['All', 'Products', 'Free', 'Services', 'Content'] as const;
const blank = (): Draft => ({ title: '', description: '', price: '', image: '', url: '', type: 'Product', hidden: false, featured: false });
const isDrive = (url: string) => /(?:drive|docs)\.google\.com\//i.test(url);
const isOwner = (user: User | null) => user?.email?.toLowerCase() === OWNER && user.emailVerified && user.providerData.some(provider => provider.providerId === 'google.com');

export default function CreatorHub() {
  const [items, setItems] = useState<HubItem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [filter, setFilter] = useState<string>('All');
  const [admin, setAdmin] = useState(location.pathname.endsWith('/admin'));
  const [user, setUser] = useState<User | null>(null);
  const [authMessage, setAuthMessage] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [inboxError, setInboxError] = useState('');
  const [inboxAttempt, setInboxAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingItem, setUpdatingItem] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HubItem | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Draft>(blank());
  const [error, setError] = useState('');
  const [ask, setAsk] = useState({ name: '', email: '', question: '' });
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState('');
  const ownerSignedIn = isOwner(user);

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, nextUser => {
      setUser(nextUser);
      if (!isOwner(nextUser)) { setQuestions([]); setInboxError(''); }
    });
  }, []);

  useEffect(() => {
    const syncView = () => setAdmin(location.pathname.endsWith('/admin'));
    window.addEventListener('popstate', syncView);
    return () => window.removeEventListener('popstate', syncView);
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let active = true;
    creatorApi<HubItem[]>('/items').then(data => { if (active) { setItems(data); setLoadError(''); } })
      .catch(err => { if (active) { setLoadError(err.message); setNotice(err.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user, loadAttempt]);

  useEffect(() => {
    if (!admin || !ownerSignedIn) return;
    let active = true;
    creatorApi<Question[]>('/questions').then(data => { if (active) { setQuestions(data); setInboxError(''); } }).catch(err => { if (active) { setInboxError(err.message); setNotice(err.message); } });
    return () => { active = false; };
  }, [admin, ownerSignedIn, inboxAttempt]);

  const visible = useMemo(() => items
    .filter(item => !item.hidden)
    .filter(item => filter === 'All' || item.type.toLowerCase() === filter.replace(/s$/, '').toLowerCase())
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (a.order ?? 0) - (b.order ?? 0)), [items, filter]);

  const openNew = () => { setEditing('new'); setForm(blank()); setError(''); };
  const openEdit = (item: HubItem) => {
    const draft: Draft = { title: item.title, description: item.description, price: item.price, image: item.image, url: item.url, type: item.type, hidden: item.hidden, featured: item.featured };
    setEditing(item.id); setForm(draft); setError('');
  };

  const submitItem = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    const url = form.url.trim();
    if (!/^https:\/\//i.test(url)) return setError('Add a valid HTTPS link.');
    if (form.type === 'Product' && isDrive(url)) return setError('Paid products can’t use Google Drive links. Add your Topmate link instead.');
    setSaving(true);
    try {
      const item = editing === 'new'
        ? await creatorApi<HubItem>('/items', { method: 'POST', body: JSON.stringify({ ...form, url }) })
        : await creatorApi<HubItem>(`/items/${editing}`, { method: 'PATCH', body: JSON.stringify({ ...form, url }) });
      setItems(current => editing === 'new' ? [...current, item] : current.map(row => row.id === item.id ? item : row));
      setEditing(null); setNotice(editing === 'new' ? 'Item added to your shelf.' : 'Item changes saved.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save this item.'); }
    finally { setSaving(false); }
  };

  const saveItemPatch = async (item: HubItem, changes: Partial<HubItem>) => {
    setUpdatingItem(item.id);
    try {
      const updatedFields = { ...item, ...changes };
      const payload: Draft = { title: updatedFields.title, description: updatedFields.description, price: updatedFields.price, image: updatedFields.image, url: updatedFields.url, type: updatedFields.type, hidden: updatedFields.hidden, featured: updatedFields.featured };
      const updated = await creatorApi<HubItem>(`/items/${item.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      setItems(current => current.map(row => row.id === item.id ? updated : row));
      setNotice('Changes saved.');
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Could not update this item.'); }
    finally { setUpdatingItem(null); }
  };

  const removeItem = async (id: string) => {
    setDeleting(true);
    try { await creatorApi(`/items/${id}`, { method: 'DELETE' }); setItems(current => current.filter(item => item.id !== id)); setDeleteTarget(null); setNotice('Item deleted.'); }
    catch (err) { setNotice(err instanceof Error ? err.message : 'Could not delete this item.'); }
    finally { setDeleting(false); }
  };

  const moveItem = async (index: number, direction: -1 | 1) => {
    const next = [...items]; const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next.map((item, position) => ({ ...item, order: position })));
    setOrdering(true);
    try { await creatorApi('/items/order', { method: 'PUT', body: JSON.stringify({ ids: next.map(item => item.id) }) }); }
    catch (err) { setItems(items); setNotice(err instanceof Error ? err.message : 'Could not save item order.'); }
    finally { setOrdering(false); }
  };

  const submitQuestion = async (event: FormEvent) => {
    event.preventDefault(); setNotice('');
    try { await creatorApi('/questions', { method: 'POST', body: JSON.stringify(ask) }); setAsk({ name: '', email: '', question: '' }); setSent(true); }
    catch (err) { setNotice(err instanceof Error ? err.message : 'Could not send your question.'); }
  };

  const deleteQuestion = async (id: string) => {
    try { await creatorApi(`/questions/${id}`, { method: 'DELETE' }); setQuestions(current => current.filter(question => question.id !== id)); }
    catch (err) { setNotice(err instanceof Error ? err.message : 'Could not delete this question.'); }
  };

  const signIn = async () => {
    setAuthBusy(true); setAuthMessage('');
    if (!firebaseConfigured) { setAuthMessage('Firebase is not configured for this deployment.'); setAuthBusy(false); return; }
    try {
      const credential = await signInWithPopup(firebaseAuth, googleProvider);
      setAuthBusy(false);
      if (!isOwner(credential.user)) setAuthMessage('This Google account does not have admin access. Choose the approved account and try again.');
    }
    catch (err) { setAuthMessage(err instanceof Error ? err.message : 'Google sign-in failed.'); setAuthBusy(false); }
  };

  const changeView = (next: boolean) => {
    setAdmin(next); setNotice(''); history.pushState({}, '', next ? '/creator/admin' : '/creator');
  };

  return <div className="hub min-h-screen bg-[#090909] text-[#f2f0ec]">
    <header className="hub-nav">
      <a href="/" className="hub-brand">ABHINAY <span>·</span> CREATOR HUB</a>
      <div>
        <a className="hub-navlink" href="/#creator">Portfolio</a>
        <a className="hub-navlink" href="https://www.instagram.com/abhinaydecoded/" target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13}/></a>
        {user && <button className="hub-admin" onClick={() => void signOut(firebaseAuth)}><LogOut size={13}/> SIGN OUT</button>}
        <button className="hub-admin" onClick={() => changeView(!admin)}>{admin ? 'PUBLIC VIEW' : 'ADMIN'} <span>↗</span></button>
      </div>
    </header>
    <main className="hub-main">
      {notice && <div className="hub-toast" role="status" aria-live="polite"><span>{notice}</span><button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}
      {admin && !ownerSignedIn ? <section className="hub-login">
        <p className="hub-eyebrow"><LockKeyhole size={13}/> OWNER SIGN IN</p>
        <h1>Welcome <i>back.</i></h1>
        <p className="hub-muted">Continue with Google to open the private creator workspace.</p>
        {user && <p className="hub-error">This Google account doesn’t have admin access. Choose the approved account and try again.</p>}
        <button className="hub-primary hub-google-button" disabled={authBusy} onClick={() => void signIn()}><Chrome size={17}/>{authBusy ? 'Redirecting to Google…' : 'Continue with Google'} <ArrowUpRight size={15}/></button>
        {authMessage && <p className="hub-muted" role="status">{authMessage}</p>}
      </section> : admin ? <>
        <div className="hub-admin-head"><div><p className="hub-eyebrow"><LockKeyhole size={13}/> PRIVATE WORKSPACE</p><h1>Creator <i>studio.</i></h1><p className="hub-muted">Manage your links, resources and community questions.</p></div><button className="hub-primary" onClick={openNew}><Plus size={16}/> Add an item</button></div>
        <div className="hub-stats"><div><b>{items.length}</b><span>ITEMS</span></div><div><b>{items.reduce((total, item) => total + item.clicks, 0)}</b><span>LINK CLICKS</span></div><div><b>{questions.length}</b><span>STUDENT QUESTIONS</span></div></div>
        <AIGatewaySettings />
        <div className="hub-admin-layout"><section className="hub-manage"><div className="hub-section-label">YOUR LIBRARY <span>{items.length} ITEMS</span></div>
          {items.map((item, index) => <article className="hub-manage-row" key={item.id}>
            <img src={item.image || 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=160&q=80'} alt={`${item.title} preview`} width="160" height="160" loading="lazy" decoding="async"/><div className="hub-row-info"><b>{item.title}</b><span>{item.type} · {item.price || 'No price'} · {item.clicks} clicks {item.featured && '· Featured'}</span></div>
            <span className={item.hidden ? 'hub-state off' : 'hub-state'}>{item.hidden ? 'Hidden' : 'Live'}</span><div className="hub-row-actions">
              <button type="button" title="Move up" aria-label={`Move ${item.title} up`} disabled={ordering || index === 0} onClick={() => void moveItem(index, -1)}><ArrowUp size={15}/></button><button type="button" title="Move down" aria-label={`Move ${item.title} down`} disabled={ordering || index === items.length - 1} onClick={() => void moveItem(index, 1)}><ArrowDown size={15}/></button>
              <button type="button" title="Edit" aria-label={`Edit ${item.title}`} onClick={() => openEdit(item)}>Edit</button><button type="button" title={item.hidden ? 'Show' : 'Hide'} aria-label={`${item.hidden ? 'Show' : 'Hide'} ${item.title}`} disabled={updatingItem === item.id} onClick={() => void saveItemPatch(item, { hidden: !item.hidden })}>{item.hidden ? <Eye size={15}/> : <EyeOff size={15}/>}</button>
              <button type="button" title="Feature" aria-label={`${item.featured ? 'Unfeature' : 'Feature'} ${item.title}`} disabled={updatingItem === item.id} className={item.featured ? 'is-featured' : ''} onClick={() => void saveItemPatch(item, { featured: !item.featured })}><Sparkles size={15}/></button><button type="button" title="Delete" aria-label={`Delete ${item.title}`} onClick={() => setDeleteTarget(item)}><Trash2 size={15}/></button>
            </div>
          </article>)}
          {!items.length && <div className="hub-muted hub-empty">{loading ? 'Loading your items…' : loadError ? <><p>We couldn’t load the library.</p><button className="hub-retry" onClick={() => setLoadAttempt(value => value + 1)}>Try again <ArrowUpRight size={13}/></button></> : 'Your library is empty. Add your first item.'}</div>}
        </section><section className="hub-manage"><div className="hub-section-label">STUDENT INBOX <span>{questions.length} MESSAGES</span></div>
          {questions.length ? questions.map(question => <article className="hub-question" key={question.id}><div><b>{question.name}</b><span>{question.email} · {new Date(question.created_at).toLocaleDateString()}</span></div><p>{question.question}</p><button title="Delete question" onClick={() => void deleteQuestion(question.id)}><Trash2 size={15}/></button></article>) : <div className="hub-muted hub-empty">{inboxError ? <><p>We couldn’t load the student inbox.</p><button className="hub-retry" onClick={() => setInboxAttempt(value => value + 1)}>Try again <ArrowUpRight size={13}/></button></> : 'Your student questions will show up here.'}</div>}
        </section></div>
      </> : <>
        <section className="hub-hero"><div className="hub-hero-copy"><p className="hub-eyebrow"><span className="hub-dot"/> A LITTLE BIT OF EVERYTHING</p><h1>Things I’ve made<br/>for <i>your next step.</i></h1><p className="hub-muted hub-intro">Thoughtful resources, honest conversations, and things I wish I had when I was starting out. Pick what you need; I’m glad you’re here.</p><a className="hub-ig" href="https://www.instagram.com/abhinaydecoded/" target="_blank" rel="noreferrer"><Instagram size={15}/> @abhinaydecoded <ArrowUpRight size={14}/></a></div>
          <div className="hub-orbit"><div className="hub-orbit-ring"></div><span className="orbit-tag t1">MAKE</span><span className="orbit-tag t2">LEARN</span><span className="orbit-tag t3">SHARE</span><span className="orbit-center">a<br/><i>work<br/>in progress</i></span><span className="orbit-spark">✳</span></div>
          <div className="hub-hero-foot"><span>01 — THE RESOURCE SHELF</span><span>MADE WITH CARE · UPDATED OFTEN</span></div>
        </section>
        <section className="hub-shelf"><div className="hub-shelf-head"><div><p className="hub-eyebrow">A FEW GOOD THINGS</p><h2>The resource <i>shelf.</i></h2></div><span className="hub-count">{String(visible.length).padStart(2, '0')} ITEMS</span></div>
          <div className="hub-filters">{filters.map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value}<span>{value === 'All' ? items.filter(item => !item.hidden).length : items.filter(item => !item.hidden && item.type.toLowerCase() === value.replace(/s$/, '').toLowerCase()).length}</span></button>)}</div>
          <div className="hub-grid">{visible.map((item, index) => <article key={item.id} className={`hub-card ${item.featured ? 'featured' : ''}`}><div className="hub-card-image"><img src={item.image || 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85'} alt={`${item.title} preview`} width="900" height="600" loading="lazy" decoding="async"/><span>{item.type}</span>{item.featured && <em>✳ PICKED FOR YOU</em>}</div><div className="hub-card-content"><div className="hub-card-title"><h3>{item.title}</h3><span>{item.price || 'Explore'}</span></div><p>{item.description}</p><a className="hub-card-link" href={item.url} onClick={() => { void creatorApi(`/items/${item.id}/click`, { method: 'POST' }).catch(() => undefined); }} target="_blank" rel="noreferrer">{item.type === 'Content' ? 'WATCH / READ' : item.type === 'Service' ? 'LET’S TALK' : item.type === 'Free' ? 'GET THE RESOURCE' : 'GET IT ON TOPMATE'}<ArrowUpRight size={15}/></a></div><span className="hub-card-index">{String(index + 1).padStart(2, '0')}</span></article>)}</div>
          {!loading && visible.length === 0 && <p className="hub-empty">{notice || 'Nothing here just yet. Check back soon.'}</p>}
        </section>
        <section className="hub-help"><div><p className="hub-eyebrow"><BookOpen size={13}/> FOR THE STUDENTS FIGURING IT OUT</p><h2>Stuck somewhere?<br/><i>Let’s figure it out.</i></h2><p className="hub-muted">Drop your question below. I read every note and will do my best to point you in the right direction.</p></div>
          <form className="hub-ask" onSubmit={submitQuestion}><label>Your name<input required value={ask.name} onChange={event => setAsk({ ...ask, name: event.target.value })} placeholder="What should I call you?"/></label><label>Email address<input required type="email" value={ask.email} onChange={event => setAsk({ ...ask, email: event.target.value })} placeholder="you@example.com"/></label><label>What’s on your mind?<textarea required value={ask.question} onChange={event => setAsk({ ...ask, question: event.target.value })} placeholder="Share a little context so I can help…" rows={3}/></label><button className="hub-primary" type="submit">Send your question <ArrowUpRight size={15}/></button>{sent && <span className="hub-success"><Check size={14}/> Your note is in. Thanks for reaching out.</span>}</form>
        </section>
      </>}
      <footer className="hub-footer"><span>ABHINAY · MADE WITH CARE, IN INDIA</span><a href="/">BACK TO PORTFOLIO ↑</a></footer>
    </main>
    <Dialog open={Boolean(editing)} onOpenChange={open => { if (!open && !saving) setEditing(null); }}>
      <DialogContent className="hub-modal" showCloseButton={false}>
        <form onSubmit={submitItem}>
          <div className="hub-modal-top"><div><p className="hub-eyebrow">CREATOR STUDIO</p><DialogTitle id="hub-editor-title">{editing === 'new' ? 'Add to the shelf' : 'Edit this item'}</DialogTitle><DialogDescription className="sr-only">{editing === 'new' ? 'Add a resource to the public shelf.' : 'Edit the selected shelf item.'}</DialogDescription></div><button type="button" disabled={saving} onClick={() => setEditing(null)} aria-label="Close editor"><X/></button></div>
          <div className="hub-form-grid"><label>Title<input required autoFocus value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="A helpful resource"/></label><label>Type<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value as Kind })}>{kinds.map(kind => <option key={kind}>{kind}</option>)}</select></label><label className="wide">Description<textarea required value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} rows={3}/></label><label>Price or label<input required value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} placeholder="₹299 / Free / Watch"/></label><label>Image URL<input type="url" value={form.image} onChange={event => setForm({ ...form, image: event.target.value })} placeholder="https://…"/></label><label className="wide">Destination link<input required type="url" value={form.url} onChange={event => setForm({ ...form, url: event.target.value })} placeholder="https://topmate.io/…"/></label></div>
          <label className="hub-feature-check"><input type="checkbox" checked={form.featured} onChange={event => setForm({ ...form, featured: event.target.checked })}/> Feature this item</label>{error && <p className="hub-error" role="alert">{error}</p>}<div className="hub-modal-actions"><button type="button" className="hub-cancel" disabled={saving} onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="hub-primary" disabled={saving}>{saving ? 'Saving…' : 'Save item'} {saving ? <span className="hub-spinner"/> : <ExternalLink size={14}/>}</button></div>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(deleteTarget)} onOpenChange={open => { if (!open && !deleting) setDeleteTarget(null); }}>
      <DialogContent className="hub-modal hub-confirm" showCloseButton={false}>
        {deleteTarget && <section><div className="hub-modal-top"><div><p className="hub-eyebrow">REMOVE FROM SHELF</p><DialogTitle id="delete-title">Delete this item?</DialogTitle><DialogDescription className="sr-only">Confirm deletion of this item from your public shelf.</DialogDescription></div><button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} aria-label="Close confirmation"><X/></button></div><p className="hub-modal-description">“{deleteTarget.title}” will be removed from your public page.</p><div className="hub-modal-actions"><button type="button" className="hub-cancel" disabled={deleting} onClick={() => setDeleteTarget(null)}>Keep item</button><button type="button" className="hub-danger" disabled={deleting} onClick={() => void removeItem(deleteTarget.id)}>{deleting ? 'Deleting…' : 'Delete item'} <Trash2 size={14}/></button></div></section>}
      </DialogContent>
    </Dialog>
  </div>;
}
