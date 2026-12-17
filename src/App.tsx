import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { CalendarDays, Scissors, ShieldCheck, LogOut, RefreshCw, CheckCircle2 } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type Service = { id: string; name: string; price: number; duration_minutes: number }
type Employee = { id: string; full_name: string }
type Slot = { slot_start: string }
type Receipt = { appointment_id: string; starts_at: string; ends_at: string; service_name: string; price: number; status: string }
type Appointment = { id: string; starts_at: string; ends_at: string; status: string; client_name_snapshot: string; client_phone_snapshot: string; service_name_snapshot: string; price_snapshot: number }
const SHOP='rincon-for-men'
const money=(n:number)=>new Intl.NumberFormat('es-PY',{maximumFractionDigits:0}).format(n)+' Gs.'
const dateLabel=(v:string)=>new Date(v).toLocaleString('es-PY',{dateStyle:'full',timeStyle:'short'})
const localDate=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`

export default function App(){
 const [path,setPath]=useState(window.location.pathname)
 useEffect(()=>{const fn=()=>setPath(window.location.pathname);window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)},[])
 const navigate=(to:string)=>{window.history.pushState({},'',to);setPath(to)}
 return path.startsWith('/admin')?<Admin navigate={navigate}/>:<Booking/>
}
function Booking(){
 const [services,setServices]=useState<Service[]>([]),[employees,setEmployees]=useState<Employee[]>([])
 const [serviceId,setServiceId]=useState(''),[employeeId,setEmployeeId]=useState(''),[date,setDate]=useState(localDate(new Date()))
 const [slots,setSlots]=useState<Slot[]>([]),[slot,setSlot]=useState(''),[name,setName]=useState(''),[phone,setPhone]=useState('')
 const [receipt,setReceipt]=useState<Receipt|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const selectedService=services.find(s=>s.id===serviceId)
 useEffect(()=>{let alive=true;async function load(){
  if(!isSupabaseConfigured){setError('Falta configurar las variables de Supabase.');return}
  const {data:shop,error:se}=await supabase.from('barbershops').select('id').eq('slug',SHOP).eq('is_public',true).eq('is_active',true).maybeSingle()
  if(se||!shop){setError('La agenda todavía no está publicada. El administrador debe completar la configuración inicial.');return}
  const [s,e]=await Promise.all([supabase.from('services').select('id,name,price,duration_minutes').eq('barbershop_id',shop.id).eq('is_active',true).order('price'),supabase.from('employees').select('id,full_name').eq('barbershop_id',shop.id).eq('is_active',true)])
  if(!alive)return
  if(s.error||e.error){setError(s.error?.message||e.error?.message||'No se pudo cargar la agenda.');return}
  const ss=(s.data||[]) as Service[],ee=(e.data||[]) as Employee[];setServices(ss);setEmployees(ee)
  if(ss[0])setServiceId(ss[0].id);if(ee[0])setEmployeeId(ee[0].id)
 };void load();return()=>{alive=false}},[])
 useEffect(()=>{let alive=true;async function load(){
  setSlots([]);setSlot('');if(!serviceId||!employeeId||!date)return
  const {data,error:e}=await supabase.rpc('get_public_booking_slots',{p_slug:SHOP,p_service_id:serviceId,p_employee_id:employeeId,p_date:date})
  if(!alive)return;if(e)setError(e.message);else{setError('');setSlots((data||[]) as Slot[])}
 };void load();return()=>{alive=false}},[serviceId,employeeId,date])
 async function reserve(e:FormEvent){e.preventDefault();setError('');if(!slot||!name.trim()||phone.trim().length<6){setError('Completá tus datos y elegí un horario.');return}
  setBusy(true);try{const {data,error:e}=await supabase.rpc('create_public_appointment',{p_slug:SHOP,p_service_id:serviceId,p_employee_id:employeeId,p_starts_at:slot,p_client_name:name.trim(),p_client_phone:phone.trim()})
   if(e)setError(e.message);else{const row=(data?.[0]||null) as Receipt|null;if(row)setReceipt(row);else setError('No recibimos el comprobante. Actualizá la agenda antes de intentar otra vez.')}
  }finally{setBusy(false)}
 }
 return <main className="public-shell"><header className="brand"><div className="brand-mark"><Scissors size={22}/></div><div><span>RINCÓN</span><small>FOR MEN</small></div><a href="/admin">ADMIN</a></header>
 <section className="hero"><span className="eyebrow">LUQUE · PARAGUAY</span><h1>Tu próximo corte,<br/><em>sin esperar.</em></h1><p>Elegí el servicio, encontrá tu horario y reservá en segundos.</p></section>
 {receipt?<section className="panel success-panel"><CheckCircle2 size={42}/><h2>¡Turno confirmado!</h2><p>Tu reserva quedó registrada correctamente.</p><div className="receipt"><b>{receipt.service_name}</b><span>{dateLabel(receipt.starts_at)}</span><strong>{money(Number(receipt.price))}</strong></div><button className="primary" onClick={()=>{setReceipt(null);setName('');setPhone('');setSlot('')}}>Hacer otra reserva</button></section>:
 <form className="panel booking-panel" onSubmit={reserve}><div className="section-heading"><span>01</span><div><h2>Elegí tu servicio</h2><p>Servicios disponibles</p></div></div>
 <div className="service-list">{services.map(s=><button type="button" key={s.id} className={`service-option ${serviceId===s.id?'selected':''}`} onClick={()=>setServiceId(s.id)}><Scissors size={19}/><span><b>{s.name}</b><small>{s.duration_minutes} minutos</small></span><strong>{money(Number(s.price))}</strong></button>)}</div>
 <div className="section-heading"><span>02</span><div><h2>Fecha y horario</h2><p>Elegí un turno disponible</p></div></div>
 <label>Fecha<input type="date" min={localDate(new Date())} max={localDate(new Date(Date.now()+90*86400000))} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Barbero<select value={employeeId} onChange={e=>setEmployeeId(e.target.value)}>{employees.map(x=><option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label>
 <div className="slots">{slots.length?slots.map(x=><button type="button" key={x.slot_start} className={slot===x.slot_start?'slot chosen':'slot'} onClick={()=>setSlot(x.slot_start)}>{new Date(x.slot_start).toLocaleTimeString('es-PY',{hour:'2-digit',minute:'2-digit'})}</button>):<p className="muted">No hay horarios disponibles para esta fecha.</p>}</div>
 <div className="section-heading"><span>03</span><div><h2>Tus datos</h2><p>Para confirmar tu reserva</p></div></div>
 <label>Nombre completo<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="Tu nombre"/></label>
 <label>Teléfono<input required minLength={6} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+595 9XX XXX XXX"/></label>
 {error&&<p className="error">{error}</p>}<button className="primary" disabled={busy||!selectedService||!slot}>{busy?'Confirmando...':`Confirmar turno · ${selectedService?money(Number(selectedService.price)):''}`}</button><p className="fineprint"><ShieldCheck size={14}/> Confirmación automática · Sin crear una cuenta</p></form>}
 <footer>RINCÓN FOR MEN · MARTES A SÁBADO · 09:00 A 20:00</footer></main>
}
function Admin({navigate}:{navigate:(to:string)=>void}){
 const [session,setSession]=useState<Session|null>(null),[ready,setReady]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState('')
 const [error,setError]=useState(''),[appointments,setAppointments]=useState<Appointment[]>([]),[shopId,setShopId]=useState(''),[loading,setLoading]=useState(false)
 useEffect(()=>{let mounted=true;supabase.auth.getSession().then(({data})=>{if(mounted){setSession(data.session);setReady(true)}});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));return()=>{mounted=false;subscription.unsubscribe()}},[])
 useEffect(()=>{if(session)void loadDashboard()},[session])
 async function loadDashboard(){if(!session)return;setLoading(true);setError('')
  const {data:owned,error:e}=await supabase.from('barbershops').select('id').eq('owner_id',session.user.id).maybeSingle()
  if(e){setError(e.message);setLoading(false);return}
  let shop=owned
  if(!shop){
   const {data:membership,error:me}=await supabase.from('shop_memberships').select('barbershop_id').eq('user_id',session.user.id).limit(1).maybeSingle()
   if(me){setError(me.message);setLoading(false);return}
   if(membership){const {data:memberShop,error:ms}=await supabase.from('barbershops').select('id').eq('id',membership.barbershop_id).maybeSingle();if(ms){setError(ms.message);setLoading(false);return}shop=memberShop}
  }
  if(!shop){setShopId('');setAppointments([]);setLoading(false);return}
  setShopId(shop.id);const {data,error:ae}=await supabase.from('appointments').select('id,starts_at,ends_at,status,client_name_snapshot,client_phone_snapshot,service_name_snapshot,price_snapshot').eq('barbershop_id',shop.id).gte('starts_at',new Date(Date.now()-86400000).toISOString()).order('starts_at')
  if(ae)setError(ae.message);else setAppointments((data||[]) as Appointment[]);setLoading(false)
 }
 async function auth(signup:boolean){setError('');const r=signup?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password})
  if(r.error)setError(r.error.message);else if(signup&&!r.data.session)setError('Revisá tu correo para confirmar la cuenta y luego iniciá sesión.');else setSession(r.data.session)
 }
 async function setupShop(){if(!session)return;setError('');setLoading(true)
  const {data:shop,error:e}=await supabase.from('barbershops').insert({owner_id:session.user.id,name:'Rincón for men',slug:SHOP,address:'2 de Febrero, Luque',phone:'+595 972 267 106',timezone:'America/Asuncion',is_public:true,is_active:true}).select('id').single()
  if(e||!shop){setError(e?.message||'No se pudo crear la barbería.');setLoading(false);return}
  const {data:employee,error:ee}=await supabase.from('employees').insert({barbershop_id:shop.id,full_name:'Maxi Servin',is_active:true}).select('id').single()
  if(ee||!employee){setError(ee?.message||'No se pudo crear el barbero.');setLoading(false);return}
  const {error:se}=await supabase.from('services').insert([{barbershop_id:shop.id,name:'Corte',price:50000,duration_minutes:40,is_active:true},{barbershop_id:shop.id,name:'Corte y barba',price:80000,duration_minutes:60,is_active:true}])
  if(se){setError(se.message);setLoading(false);return}
  const hours=[2,3,4,5,6].map(day=>({barbershop_id:shop.id,employee_id:employee.id,day_of_week:day,opens_at:'09:00',closes_at:'20:00',is_day_off:false}))
  const {error:he}=await supabase.from('working_hours').insert(hours);if(he)setError(he.message);setLoading(false);await loadDashboard()
 }
 async function setStatus(id:string,status:string){const {error:e}=await supabase.from('appointments').update({status}).eq('id',id).eq('barbershop_id',shopId);if(e)setError(e.message);else void loadDashboard()}
 if(!ready)return <div className="admin-shell"><p>Cargando...</p></div>
 if(!session)return <main className="admin-shell"><section className="panel auth-panel"><div className="brand-mark"><ShieldCheck/></div><h1>Panel administrador</h1><p>Ingresá con tu cuenta de propietario.</p><label>Correo<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="error">{error}</p>}<button className="primary" onClick={()=>void auth(false)}>Iniciar sesión</button><button className="secondary" onClick={()=>void auth(true)}>Crear cuenta propietaria</button><a onClick={()=>navigate('/')}>Volver a reservas</a></section></main>
 return <main className="admin-shell"><header className="admin-header"><div><span className="eyebrow">RINCÓN FOR MEN</span><h1>Agenda</h1></div><div className="actions"><button className="secondary small" onClick={()=>void loadDashboard()}><RefreshCw size={15}/> Actualizar</button><button className="secondary small" onClick={()=>void supabase.auth.signOut()}><LogOut size={15}/> Salir</button></div></header>
 {!shopId?<section className="panel setup-panel"><h2>Configuración inicial</h2><p>Crearemos la peluquería, el barbero, los dos servicios y los horarios de atención.</p><button className="primary" disabled={loading} onClick={()=>void setupShop()}>{loading?'Configurando...':'Configurar Rincón for men'}</button></section>:
 <section className="panel"><div className="section-heading"><CalendarDays/><div><h2>Próximos turnos</h2><p>{appointments.length} reservas encontradas</p></div></div>{loading?<p>Cargando agenda...</p>:appointments.length===0?<p className="muted">Todavía no hay reservas.</p>:<div className="appointment-list">{appointments.map(a=><article className="appointment" key={a.id}><div><b>{a.client_name_snapshot}</b><span>{a.service_name_snapshot} · {money(Number(a.price_snapshot))}</span><small>{dateLabel(a.starts_at)} · {a.client_phone_snapshot}</small></div><div className="appointment-actions"><span className={`status ${a.status}`}>{a.status}</span><select value={a.status} onChange={e=>void setStatus(a.id,e.target.value)}><option value="confirmed">Confirmada</option><option value="completed">Completada</option><option value="no_show">No asistió</option><option value="cancelled">Cancelada</option></select></div></article>)}</div>}</section>}
 {error&&<p className="error">{error}</p>}<a onClick={()=>navigate('/')}>Ver página pública de reservas</a></main>
}