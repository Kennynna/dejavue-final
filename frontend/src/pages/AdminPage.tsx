import { useState, useRef, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, CheckCircle2, LayoutDashboard, Loader2, LockKeyhole, LogOut, Package, Plus, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminCatalog from '@/components/admin/AdminCatalog';
import ProductEditor, { type SaveProduct } from '@/components/admin/ProductEditor';
import type { ApplyBulkAction } from '@/components/admin/BulkProductActions';
import type { BulkProductResult } from '@/lib/productBulk';
import { AdminApiError, adminRequest, loadAdminCatalog, type AdminProduct } from '@/components/admin/catalog';
import '@/components/admin/admin.css';

const sections = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'catalog', label: 'Все ароматы', icon: Package },
  { id: 'featured', label: 'Избранная коллекция', icon: Sparkles },
] as const;
type Section = typeof sections[number]['id'];

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState<number>();
  const [bulkPending, setBulkPending] = useState(false);
  const mutationLock = useRef(false);
  const [editor, setEditor] = useState<AdminProduct | null | undefined>();
  const [params, setParams] = useSearchParams();
  const section: Section = sections.find(s => s.id === params.get('section'))?.id ?? 'overview';
  const client = useQueryClient();
  const navigate = (next: Section) => setParams(next === 'overview' ? {} : { section: next });
  function logout() {
    setToken(''); setEditor(undefined); setNotice(''); setActionError('');
    client.removeQueries({ queryKey: ['admin-catalog'] });
  }
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    try { return await adminRequest<T>(token, path, init); }
    catch (e) {
      if (e instanceof AdminApiError && e.status === 401) {
        logout(); setLoginError('Сессия завершена. Войдите снова.');
      }
      throw e;
    }
  }
  const catalog = useQuery({
    queryKey: ['admin-catalog', token], enabled: !!token,
    queryFn: ({ signal }) => loadAdminCatalog(token, signal), retry: false,
  });
  const products = catalog.data ?? [];
  const sessionExpired = catalog.error instanceof AdminApiError && catalog.error.status === 401;
  const patch = (id: number, body: unknown) => request<AdminProduct>(`/admin/products/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  async function toggle(product: AdminProduct, field: 'featured' | 'isActive') {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setPendingId(product.id); setActionError(''); setNotice('');
    try {
      const updated = await patch(product.id, { [field]: !product[field] });
      client.setQueryData<AdminProduct[]>(['admin-catalog', token], current => current?.map(item => item.id === updated.id ? updated : item));
      setNotice(field === 'featured' ? (product.featured ? 'Аромат убран из избранной коллекции' : 'Аромат добавлен в избранную коллекцию') : (product.isActive ? 'Аромат скрыт с витрины' : 'Аромат опубликован на витрине'));
      void client.invalidateQueries();
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Не удалось обновить товар'); }
    finally { setPendingId(undefined); mutationLock.current = false; }
  }
  const bulk: ApplyBulkAction = async (ids, action, percent) => {
    if (mutationLock.current) throw new Error('Дождитесь завершения текущей операции.');
    mutationLock.current = true; setBulkPending(true); setNotice(''); setActionError('');
    try {
      await client.cancelQueries({ queryKey: ['admin-catalog'] });
      const result = await request<BulkProductResult>('/admin/products/bulk', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, action, ...(percent === undefined ? {} : { percent }) }),
        signal: AbortSignal.timeout(25000),
      });
      const updates = new Map(result.products.map(product => [product.id, product]));
      client.setQueryData<AdminProduct[]>(['admin-catalog', token], current => current?.map(product => {
        const update = updates.get(product.id);
        return update ? { ...product, ...update } : product;
      }));
      setNotice(`Действие выполнено. Обновлено ароматов: ${result.updatedCount}.`);
      return result;
    } catch (error) {
      if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new Error('Сервер не подтвердил результат вовремя. Каталог обновляется; проверьте состояние товаров перед повтором.');
      }
      throw error;
    } finally {
      // Refresh even after a lost response: the server may already have committed.
      // The response contains authoritative changed fields, so release the UI
      // immediately. Unrelated background reads must never hold a mutation open.
      mutationLock.current = false; setBulkPending(false);
      void Promise.allSettled([
        client.invalidateQueries({ queryKey: ['admin-catalog'] }),
        client.invalidateQueries({ queryKey: ['products'] }),
        client.invalidateQueries({ queryKey: ['brands'] }),
      ]);
    }
  };
  const save: SaveProduct = async (id, form, files, onSaved, onUploaded) => {
    setNotice(''); setActionError('');
    const saved = await request<AdminProduct>(id ? `/admin/products/${id}` : '/admin/products', {
      method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    // Keep the new id if uploading fails, so a retry never creates a duplicate.
    onSaved(saved);
    if (files.length) {
      const body = new FormData(); files.forEach(file => body.append('images', file));
      try {
        const uploaded = await request<AdminProduct>(`/admin/products/${saved.id}/images`, { method: 'POST', body });
        onSaved(uploaded); onUploaded();
      } catch (e) {
        await client.invalidateQueries();
        throw new Error(`Аромат сохранён, но фото не загрузились: ${e instanceof Error ? e.message : 'повторите загрузку'}`);
      }
    }
    await client.invalidateQueries();
    setNotice('Аромат сохранён. Каталог обновлён.');
  };
  async function photoAction(id: number, value: number[] | number) {
    await request(`/admin/products/${id}/images/${Array.isArray(value) ? 'reorder' : value}`, Array.isArray(value) ? {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageIds: value }),
    } : { method: 'DELETE' });
    await client.invalidateQueries();
  }
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setLoginBusy(true); setLoginError('');
    try {
      // A new login must not reuse a failed or expired catalog query.
      client.removeQueries({ queryKey: ['admin-catalog'] });
      const result = await adminRequest<{ accessToken: string }>('', '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: fields.get('login'), password: fields.get('password') }),
      });
      setToken(result.accessToken);
    } catch (e) { setLoginError(e instanceof Error ? e.message : 'Не удалось войти'); }
    finally { setLoginBusy(false); }
  }

  if (!token || sessionExpired) return <main className="admin-workspace grid min-h-dvh lg:grid-cols-2">
    <section className="relative hidden overflow-hidden bg-primary p-14 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
      <div aria-hidden className="admin-orbit absolute -bottom-40 -right-52 h-[650px] w-[650px] rounded-full border border-accent/30" />
      <Link to="/" className="relative w-fit font-serif text-3xl tracking-wide">Déjà vu <span className="text-accent">Parfume</span></Link>
      <div className="relative max-w-md py-20"><p className="text-xs uppercase tracking-[0.3em] text-accent">Искусство выбирать ароматы</p><h1 className="mt-6 font-serif text-6xl font-light leading-tight xl:text-7xl">Ваша коллекция.<br /><span className="italic text-accent">Ваше вдохновение.</span></h1><p className="mt-7 max-w-sm text-sm leading-7 text-primary-foreground/65">Каждый флакон хранит историю. Здесь вы управляете тем, как её увидят ваши покупатели.</p></div>
      <p className="relative text-xs tracking-wide text-primary-foreground/50">DEJAVUE · ПАНЕЛЬ УПРАВЛЕНИЯ</p>
    </section>
    <section className="flex items-center justify-center px-6 py-12 sm:px-12">
      <div className="w-full max-w-sm"><Link to="/" className="mb-12 inline-flex items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="h-3.5 w-3.5" />На витрину</Link><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border bg-card text-primary"><LockKeyhole className="h-5 w-5" /></div><p className="admin-eyebrow">Déjà vu Parfume</p><h2 className="admin-heading mt-3 text-4xl">Рады вашему возвращению</h2><p className="mt-3 text-sm text-muted-foreground">Войдите, чтобы управлять коллекцией ароматов.</p>
        <form className="mt-8 space-y-5" onSubmit={login}>
          <label className="admin-field">Логин<Input name="login" autoComplete="username" placeholder="Ваш логин" required disabled={loginBusy} className="h-12 bg-card" /></label>
          <label className="admin-field">Пароль<Input name="password" type="password" autoComplete="current-password" placeholder="Ваш пароль" required disabled={loginBusy} className="h-12 bg-card" /></label>
          {(loginError || sessionExpired) && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{loginError || 'Сессия завершена. Войдите снова.'}</p>}
          <Button className="h-12 w-full" disabled={loginBusy}>{loginBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}{loginBusy ? 'Входим…' : 'Войти в панель'}</Button>
        </form>
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />Доступ только для администратора</p>
      </div>
    </section>
  </main>;

  const title = section === 'overview' ? 'Всё начинается с аромата' : section === 'catalog' ? 'Ваша коллекция ароматов' : 'Избранная коллекция';
  return <div className="admin-workspace min-h-dvh lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
    <aside className="border-b bg-card lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
      <Link to="/admin" className="block px-6 py-6 lg:py-9"><span className="font-serif text-2xl font-semibold text-primary">Déjà vu Parfume</span><span className="mt-1 block text-[9px] uppercase tracking-[0.24em] text-muted-foreground">Управление коллекцией</span></Link>
      <p className="admin-eyebrow mb-3 hidden px-6 lg:block">Рабочее пространство</p>
      <nav aria-label="Разделы панели" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-4">{sections.map(({ id, label, icon: Icon }) => <button key={id} disabled={bulkPending} onClick={() => navigate(id)} aria-current={section === id ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-xs transition-colors ${section === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}><Icon className="h-4 w-4 shrink-0" /><span>{label}</span>{id === 'catalog' && catalog.data && <span className="ml-auto pl-2 text-[10px] opacity-60">{products.length}</span>}</button>)}</nav>
      <div className="mt-auto hidden p-4 lg:block"><div className="mb-4 rounded-xl border border-accent/30 bg-secondary/40 p-4"><Sparkles className="mb-3 h-5 w-5 text-accent" /><p className="font-serif text-xl">Детали создают впечатление</p><p className="mt-2 text-[11px] leading-5 text-muted-foreground">Красивые фотографии и точные описания раскрывают характер вашей коллекции.</p></div><Link to="/" className="flex items-center justify-between rounded-lg px-3 py-3 text-xs text-muted-foreground hover:bg-secondary">Перейти на витрину <ArrowUpRight className="h-4 w-4" /></Link></div>
    </aside>
    <div className="min-w-0">
      <header className="flex min-h-20 items-center justify-between gap-3 border-b bg-card/60 px-5 sm:px-8 lg:px-10"><p className="text-xs text-muted-foreground">Панель управления <span className="mx-2 opacity-40">/</span><span className="text-foreground">{sections.find(s => s.id === section)?.label}</span></p><div className="flex items-center gap-3"><span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary"><ShieldCheck className="h-4 w-4" /></span>Администратор</span><Button variant="ghost" size="icon" disabled={bulkPending} onClick={logout} aria-label="Выйти из панели" title="Выйти"><LogOut className="h-4 w-4" /></Button></div></header>
      <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5"><div><p className="admin-eyebrow">{section === 'overview' ? 'Коллекция под вашим контролем' : 'Каталог Dejavue'}</p><h1 className="admin-heading mt-2 text-3xl sm:text-4xl lg:text-[42px]">{title}</h1><p className="mt-3 max-w-xl text-xs leading-6 text-muted-foreground">{section === 'overview' ? 'Состояние витрины, избранные ароматы и внимание к каждой детали.' : section === 'featured' ? 'Выберите акценты витрины. На главной показываются первые 6 активных избранных ароматов.' : 'Создавайте, редактируйте и открывайте покупателям новые истории.'}</p></div><div className="flex gap-2"><Button variant="outline" size="icon" disabled={catalog.isFetching || bulkPending || pendingId !== undefined} onClick={() => void catalog.refetch()} aria-label="Обновить каталог" title="Обновить"><RefreshCw className={`h-4 w-4 ${catalog.isFetching ? 'animate-spin' : ''}`} /></Button><Button disabled={bulkPending || pendingId !== undefined} onClick={() => setEditor(null)}><Plus className="h-4 w-4" />Добавить аромат</Button></div></div>
        {notice && <p role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm text-primary"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</p>}
        {actionError && <p role="alert" className="mb-5 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{actionError}</p>}
        {catalog.isPending ? <div role="status" className="admin-panel flex min-h-72 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Собираем вашу коллекцию…</div> : catalog.isError ? <div role="alert" className="admin-panel py-16 text-center"><p className="font-serif text-2xl">Не удалось загрузить каталог</p><p className="mx-auto my-4 max-w-md px-4 text-sm text-muted-foreground">{catalog.error.message}</p><Button variant="outline" onClick={() => void catalog.refetch()}>Попробовать снова</Button></div> : section === 'overview' ? <AdminOverview products={products} onCatalog={() => navigate('catalog')} onFeatured={() => navigate('featured')} onEdit={setEditor} /> : <AdminCatalog key={section} products={products} featuredOnly={section === 'featured'} pendingId={pendingId} bulkPending={bulkPending} onBulk={bulk} onEdit={setEditor} onCreate={() => setEditor(null)} onCatalog={() => navigate('catalog')} onToggle={(p, field) => void toggle(p, field)} />}
        <footer className="mt-10 flex flex-wrap justify-between gap-3 border-t pt-5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70"><span>Déjà vu Parfume · Управление коллекцией</span><Link to="/" className="flex items-center gap-1 hover:text-primary">Открыть витрину <ArrowUpRight className="h-3 w-3" /></Link></footer>
      </main>
    </div>
    {editor !== undefined && <ProductEditor key={editor?.id ?? 'new'} product={editor} onClose={() => setEditor(undefined)} onSave={save} onPhotoAction={photoAction} />}
  </div>;
}
