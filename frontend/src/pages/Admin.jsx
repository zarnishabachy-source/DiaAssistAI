import { useEffect, useState } from 'react'
import { api, money } from '../api.js'
import { Err, Ok, Modal, Avatar, stateBadge, ReportSummary } from '../components.jsx'
import { Icon } from '../icons.jsx'

export default function Admin() {
  const [ov, setOv] = useState(null)
  const [users, setUsers] = useState([])
  const [patients, setPatients] = useState([])
  const [patientSearch, setPatientSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [patientLoading, setPatientLoading] = useState(false)
  const [reportModal, setReportModal] = useState(null)
  const [kb, setKb] = useState(null)
  const [fb, setFb] = useState(null)
  const [contact, setContact] = useState([])
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState('')
  const [blogs, setBlogs] = useState([])
  const [blog, setBlog] = useState(null)   // blog being created / edited

  const load = () => {
    api.get('/admin/overview').then(setOv).catch((e) => setError(e.message))
    api.get('/admin/users').then(setUsers).catch(() => {})
    api.get('/admin/patients').then(setPatients).catch(() => {})
    api.get('/kb/status').then(setKb).catch(() => {})
    api.get('/admin/feedback').then(setFb).catch(() => {})
    api.get('/admin/contact').then(setContact).catch(() => {})
    api.get('/blogs').then(setBlogs).catch(() => {})
  }
  useEffect(() => { load() }, [])
  const run = async (fn, msg, key = '') => {
    setError(''); setOk(''); setBusy(key)
    try { const r = await fn(); setOk(typeof msg === 'function' ? msg(r) : msg); load() } catch (e) { setError(e.message) } finally { setBusy('') }
  }

  const viewPatient = async (id) => {
    setPatientLoading(true)
    setError('')
    try {
      const data = await api.get(`/admin/patients/${id}`)
      setSelectedPatient(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setPatientLoading(false)
    }
  }

  const pending = users.filter((u) => u.role === 'doctor' && !u.approved)
  const filteredPatients = patients.filter((p) => {
    const q = patientSearch.trim().toLowerCase()
    return !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || (p.diabetes_type || '').toLowerCase().includes(q)
  })
  const Stat = ({ n, l }) => <div className="card stat"><b>{n}</b><span className="muted">{l}</span></div>

  return (
    <div className="wrap">
      <h2>Administration</h2>
      <Err text={error} /><Ok text={ok} />
      {ov && <div className="grid g4"><Stat n={ov.patients} l="Patients" /><Stat n={ov.doctors} l="Approved doctors" /><Stat n={ov.pending_doctors} l="Doctors awaiting approval" /><Stat n={ov.appointments} l="Appointments" /><Stat n={ov.upcoming} l="Upcoming" /><Stat n={ov.chat_messages} l="AI chat messages" /></div>}

      <div className="card" style={{ marginTop: '1rem' }}><h3>Doctor approvals</h3>
        {pending.length === 0 && <p className="muted">No doctors waiting.</p>}
        {pending.map((u) => <div key={u.id} className="row between" style={{ padding: '.4rem 0' }}><span>{u.name} · {u.email}</span>
          <button className="btn sm" onClick={() => run(() => api.post(`/admin/doctors/${u.doctor_id}/approval`, { approved: true }), `${u.name} approved.`)}>Approve</button></div>)}
      </div>

      <div className="card" style={{ marginTop: '1rem' }} id="patients-section">
        <div className="row between" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Registered patients ({filteredPatients.length})</h3>
            <p className="muted" style={{ margin: '.2rem 0 0' }}>Patient diabetes records, appointments history and attached lab reports.</p>
          </div>
          <input
            placeholder="Search patient by name or email…"
            value={patientSearch}
            onChange={(e) => setPatientSearch(e.target.value)}
            style={{ maxWidth: 280, margin: 0 }}
          />
        </div>

        {filteredPatients.length === 0 ? (
          <p className="muted" style={{ marginTop: '1rem' }}>No patients found.</p>
        ) : (
          <table style={{ marginTop: '.8rem' }}>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Diabetes type</th>
                <th>Appointments</th>
                <th>Reports</th>
                <th>Joined</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="row" style={{ gap: '.6rem' }}>
                      <Avatar name={p.name} size="sm" />
                      <div>
                        <b>{p.name}</b>
                        <div className="muted">{p.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="badge teal">{p.diabetes_type || 'Not specified'}</span>
                  </td>
                  <td>
                    <b>{p.total_appointments}</b> {p.total_appointments === 1 ? 'visit' : 'visits'}
                    {p.upcoming_appointments > 0 && (
                      <span className="badge green" style={{ marginLeft: '.4rem', fontSize: '.72rem' }}>
                        {p.upcoming_appointments} upcoming
                      </span>
                    )}
                  </td>
                  <td>
                    {p.reports_count > 0 ? (
                      <span className="badge amber"><Icon name="flask" size={12} /> {p.reports_count} attached</span>
                    ) : (
                      <span className="muted">None</span>
                    )}
                  </td>
                  <td className="muted">{p.created_at?.slice(0, 10)}</td>
                  <td>
                    <span className={`badge ${p.active ? 'green' : 'red'}`}>
                      {p.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      className="btn sm"
                      style={{ marginRight: '.4rem' }}
                      disabled={patientLoading}
                      onClick={() => viewPatient(p.id)}
                    >
                      <Icon name="eye" size={14} /> View details
                    </button>
                    <button
                      className="btn ghost sm"
                      onClick={() => run(() => api.post(`/admin/users/${p.id}/active`, { active: !p.active }), 'Status updated.')}
                    >
                      {p.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}><h3>Knowledge base (RAG training)</h3>
        {kb && <>
          <p className="muted">Index: {kb.index_exists ? `trained (${kb.n_chunks} chunks, ${kb.embedding_model})` : 'not trained yet'} {kb.trained_at ? `· ${kb.trained_at}` : ''}</p>
          {kb.pending && <div className="warn">{kb.n_pending} document change(s) not yet trained. Press Train.</div>}
          <table><thead><tr><th>Document</th><th>Size</th><th>Status</th><th>Chunks</th></tr></thead>
            <tbody>{kb.documents.map((d) => <tr key={d.name}><td>{d.name}</td><td>{Math.round(d.size / 1024)} KB</td><td><span className={`badge ${d.status === 'trained' ? 'green' : 'amber'}`}>{d.status}</span></td><td>{d.chunks ?? '-'}</td></tr>)}</tbody></table>
        </>}
        <div className="row" style={{ marginTop: '.8rem' }}>
          <input type="file" style={{ flex: 1 }} accept=".pdf,.txt,.md,.docx" id="kbfile" />
          <button className="btn ghost" disabled={busy === 'up'} onClick={() => { const f = document.getElementById('kbfile').files[0]; if (!f) return setError('Choose a file first.'); const fd = new FormData(); fd.append('file', f); run(() => api.form('/kb/upload', fd), (r) => `${r.name}: ${r.outcome}. ${r.note}`, 'up') }}>Upload document</button>
          <button className="btn" disabled={busy === 'train'} onClick={() => run(() => api.post('/kb/train'), (r) => `Training finished: ${r.n_docs} documents, ${r.n_chunks} chunks in ${r.seconds}s.`, 'train')}>{busy === 'train' ? 'Training…' : 'Train'}</button>
          <button className="btn ghost" disabled={busy === 'train'} onClick={() => run(() => api.post('/kb/train?full=true'), 'Full retraining finished.', 'train')}>Full retrain</button>
        </div>
      </div>

      <div className="grid g2" style={{ marginTop: '1rem' }}>
        <div className="card"><h3>Answer feedback</h3>{fb && <p>👍 {fb.helpful} · 👎 {fb.not_helpful} · {fb.answers} answers</p>}</div>
        <div className="card"><h3>Contact messages</h3>{contact.length === 0 && <p className="muted">None.</p>}
          {contact.slice(0, 8).map((m) => <div key={m.id} style={{ borderBottom: '1px solid var(--border)', padding: '.3rem 0' }}><b>{m.name}</b> ({m.email})<div className="muted">{m.message}</div></div>)}</div>
      </div>


      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="row between"><h3 style={{ margin: 0 }}>Blog articles</h3><button className="btn sm" onClick={() => setBlog({ title: '', category: '', summary: '', body: '' })}>+ New article</button></div>
        <table><tbody>{blogs.map((b) => <tr key={b.id}><td>{b.title}</td><td className="muted">{b.category}</td>
          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
            <button className="btn ghost sm" onClick={async () => setBlog(await api.get(`/blogs/${b.id}`))}>Edit</button>{' '}
            <button className="btn danger sm" onClick={() => confirm('Delete this article?') && run(() => api.del(`/admin/blogs/${b.id}`), 'Article deleted.')}>Delete</button></td></tr>)}</tbody></table>
      </div>
      {blog && (
        <Modal title={blog.id ? 'Edit article' : 'New article'} onClose={() => setBlog(null)}>
          <label style={{ marginTop: 0 }}>Title</label><input value={blog.title} onChange={(e) => setBlog({ ...blog, title: e.target.value })} />
          <label>Category</label><input value={blog.category} onChange={(e) => setBlog({ ...blog, category: e.target.value })} placeholder="e.g. Daily life" />
          <label>Short summary</label><input value={blog.summary} onChange={(e) => setBlog({ ...blog, summary: e.target.value })} />
          <label>Article text</label><textarea rows={8} value={blog.body} onChange={(e) => setBlog({ ...blog, body: e.target.value })} />
          <button className="btn" style={{ marginTop: '.8rem' }} disabled={!blog.title.trim() || !blog.body.trim()} onClick={async () => {
            const body = { title: blog.title, category: blog.category, summary: blog.summary, body: blog.body }
            await run(() => (blog.id ? api.put(`/admin/blogs/${blog.id}`, body) : api.post('/admin/blogs', body)), 'Article saved.'); setBlog(null)
          }}>Save article</button>
        </Modal>)}

      <div className="card" style={{ marginTop: '1rem' }}><h3>Users</h3>
        <table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active ? 'active' : 'disabled'}</td>
            <td>{u.role !== 'admin' && <button className="btn ghost sm" onClick={() => run(() => api.post(`/admin/users/${u.id}/active`, { active: !u.active }), 'Updated.')}>{u.active ? 'Disable' : 'Enable'}</button>}</td></tr>)}</tbody></table>
      </div>

      {selectedPatient && (
        <Modal
          title={`Patient profile: ${selectedPatient.patient.name}`}
          onClose={() => setSelectedPatient(null)}
        >
          <div style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: '.2rem' }}>
            <div className="card" style={{ background: 'var(--panel)', marginBottom: '1rem' }}>
              <div className="row between" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
                <div className="row" style={{ gap: '.8rem' }}>
                  <Avatar name={selectedPatient.patient.name} size="lg" />
                  <div>
                    <h3 style={{ margin: 0 }}>{selectedPatient.patient.name}</h3>
                    <div className="muted">{selectedPatient.patient.email}</div>
                    <div className="row" style={{ gap: '.5rem', marginTop: '.3rem', flexWrap: 'wrap' }}>
                      <span className="badge teal">{selectedPatient.patient.diabetes_type || 'No diabetes type specified'}</span>
                      <span className={`badge ${selectedPatient.patient.active ? 'green' : 'red'}`}>
                        {selectedPatient.patient.active ? 'Active' : 'Disabled'}
                      </span>
                      <span className="muted" style={{ fontSize: '.8rem' }}>Joined: {selectedPatient.patient.created_at?.slice(0, 10)}</span>
                    </div>
                  </div>
                </div>
                <button
                  className="btn ghost sm"
                  onClick={async () => {
                    const newStatus = !selectedPatient.patient.active
                    await run(() => api.post(`/admin/users/${selectedPatient.patient.id}/active`, { active: newStatus }), 'Patient account status updated.')
                    setSelectedPatient({
                      ...selectedPatient,
                      patient: { ...selectedPatient.patient, active: newStatus ? 1 : 0 }
                    })
                  }}
                >
                  {selectedPatient.patient.active ? 'Disable Account' : 'Activate Account'}
                </button>
              </div>

              <div className="grid g3" style={{ marginTop: '1rem', paddingTop: '.8rem', borderTop: '1px solid var(--border)' }}>
                <div className="stat"><b>{selectedPatient.total_appointments}</b><span>Total Appointments</span></div>
                <div className="stat"><b>{selectedPatient.appointments.filter((a) => a.report).length}</b><span>Lab Reports Attached</span></div>
                <div className="stat"><b>{selectedPatient.conversations_count}</b><span>AI Consultations</span></div>
              </div>
            </div>

            <h4 style={{ margin: '1rem 0 .5rem' }}>Appointment & Consultation History</h4>
            {selectedPatient.appointments.length === 0 ? (
              <p className="muted">This patient has not booked any appointments yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.8rem' }}>
                {selectedPatient.appointments.map((a) => (
                  <div key={a.id} className="card" style={{ padding: '.8rem 1rem' }}>
                    <div className="row between" style={{ flexWrap: 'wrap', gap: '.4rem' }}>
                      <div className="row" style={{ gap: '.5rem' }}>
                        <b>{a.doctor_name}</b>
                        <span className="muted">({a.category || a.doctor_category})</span>
                        <span className="muted">·</span>
                        <span className="muted"><Icon name="pin" size={13} /> {a.clinic_name}</span>
                      </div>
                      <div className="row" style={{ gap: '.5rem' }}>
                        {stateBadge(a)}
                        <span className="chip" style={{ fontSize: '.75rem' }}>Token #{a.token}</span>
                      </div>
                    </div>

                    <div className="row between muted" style={{ marginTop: '.4rem', fontSize: '.85rem' }}>
                      <div>📅 {a.date} at {a.time}</div>
                      <div>Fee: <b>{money(a.fee)}</b> ({a.payment_method === 'online' ? 'Paid online' : 'Cash on visit'})</div>
                    </div>

                    {a.reason && (
                      <div style={{ marginTop: '.4rem', fontSize: '.88rem' }}>
                        <span className="muted">Reason: </span>{a.reason}
                      </div>
                    )}

                    {a.doctor_notes && (
                      <div style={{ marginTop: '.5rem', background: '#f5faf9', borderLeft: '3px solid var(--teal)', padding: '.4rem .7rem', borderRadius: '4px', fontSize: '.85rem' }}>
                        <b>Doctor Notes:</b> {a.doctor_notes}
                      </div>
                    )}

                    {a.report && (
                      <div className="row" style={{ marginTop: '.6rem' }}>
                        <button
                          className="btn ghost sm"
                          onClick={() => setReportModal({ patientName: selectedPatient.patient.name, report: a.report })}
                        >
                          <Icon name="flask" size={14} /> View attached lab report values
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {reportModal && (
        <Modal
          title={`Attached Lab Report: ${reportModal.patientName}`}
          onClose={() => setReportModal(null)}
        >
          <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            <ReportSummary report={reportModal.report} />
          </div>
        </Modal>
      )}
    </div>
  )
}
