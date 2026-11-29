// import React, { useState } from 'react';
// import { Stat, PageTitle, Field, Modal, Status, Empty } from '../../components/common';
// import './LeadsPage.css';

// export default function LeadsPage({leads,allLeads,employees,onAdd,onUpdate,search,money}) { const [view,setView]=useState('Table'); return <div className="module-page module-page--leads"><div className="page-heading"><div><div className="eyebrow">SALES WORKSPACE</div><h1>Lead management</h1><p>Capture every enquiry, assign ownership, and keep the next action clear.</p></div><div className="heading-actions"><button className="btn secondary" onClick={()=>{const csv=['id,name,phone,email,source,budget,location,status,assigned,next',...leads.map(l=>[l.id,l.name,l.phone,l.email,l.source,l.budget,l.location,l.status,l.assigned,l.next].map(v=>`"${String(v||'').replace(/"/g,'""')}"`).join(','))].join('\n'); const blob=new Blob([csv],{type:'text/csv'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='estateflow-leads.csv';a.click();URL.revokeObjectURL(url)}}>↓ Export CSV</button><button className="btn primary" onClick={onAdd}>＋ Add lead</button></div></div><div className="stats-grid compact-stats"><Stat label="All leads" value={allLeads.length} change="In this workspace" icon="♧" tone="purple" foot="Total captured records"/><Stat label="New leads" value={allLeads.filter(l=>l.status==='New').length} change="Awaiting qualification" icon="✦" tone="blue" foot="Make first contact"/><Stat label="Hot opportunities" value={allLeads.filter(l=>['Hot','Negotiation'].includes(l.status)).length} change="High intent" icon="↗" tone="orange" foot="Prioritise follow-up"/><Stat label="Closed won" value={allLeads.filter(l=>l.status==='Won').length} change="Successful deals" icon="✓" tone="green" foot="Recorded conversions"/></div><section className="panel"><div className="panel-head"><div><h3>All enquiries</h3><p>{leads.length} results · Use status to move a lead through the pipeline</p></div><div className="view-toggle"><button className={view==='Table'?'selected':''} onClick={()=>setView('Table')}>☷ Table</button><button className={view==='Pipeline'?'selected':''} onClick={()=>setView('Pipeline')}>▦ Pipeline</button></div></div>{view==='Table'?<div className="table-wrap"><table><thead><tr><th>LEAD</th><th>PROPERTY NEED</th><th>ASSIGNED TO</th><th>STATUS</th><th>NEXT FOLLOW-UP</th><th>UPDATE</th></tr></thead><tbody>{leads.map((l,i)=><tr key={l.id}><td><div className="contact-cell"><div className={`tiny-avatar av-${i%4}`}>{l.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div><div><b>{l.name}</b><small>{l.id} · {l.phone}</small></div></div></td><td><b>{l.type}</b><small className="cell-sub">{l.location||'No location'}</small><small className="cell-sub">{money(l.budget)}</small></td><td><select className="inline-select" value={l.assigned||''} onChange={e=>onUpdate(l.id,{assigned:e.target.value})}><option value="">Unassigned</option>{employees.map(e=><option key={e.id}>{e.name}</option>)}</select></td><td><Status value={l.status}/></td><td>{l.next||'Not scheduled'}</td><td><select className="inline-select" value={l.status} onChange={e=>onUpdate(l.id,{status:e.target.value})}>{['New','Qualified','Hot','Site Visit','Negotiation','Won','Lost'].map(x=><option>{x}</option>)}</select></td></tr>)}</tbody></table>{!leads.length&&<Empty title="No leads found" desc={search?'Try a different search.':'Add your first lead to start building a pipeline.'}/>}</div>:<div className="kanban">{['New','Qualified','Hot','Site Visit','Negotiation','Won'].map(stage=><div className="kanban-col" key={stage}><div className="kanban-head"><span>{stage}</span><b>{leads.filter(l=>l.status===stage).length}</b></div>{leads.filter(l=>l.status===stage).map(l=><div className="kanban-card" key={l.id}><small>{l.id}</small><b>{l.name}</b><span>{l.location}</span><strong>{money(l.budget)}</strong><select value={l.status} onChange={e=>onUpdate(l.id,{status:e.target.value})}>{['New','Qualified','Hot','Site Visit','Negotiation','Won','Lost'].map(x=><option>{x}</option>)}</select></div>)}</div>)}</div>}</section></div>; }


import React, { useMemo, useState } from 'react';
import { Stat, Status, Empty } from '../../components/common';
import { parseLeadImportFile } from './importLeads';
import './LeadsPage.css';

const FIELD_ALIASES = {
  name: ['name', 'lead name', 'customer', 'customer name', 'client', 'client name', 'full name'],
  phone: ['phone', 'mobile', 'mobile number', 'phone number', 'contact', 'contact number', 'whatsapp'],
  email: ['email', 'email address', 'e-mail'],
  source: ['source', 'lead source', 'enquiry source'],
  budget: ['budget', 'price', 'amount', 'property budget'],
  location: ['location', 'city', 'area', 'address', 'locality'],
  type: ['type', 'property type', 'property', 'configuration', 'requirement'],
  assigned: ['assigned', 'assigned to', 'employee', 'sales person', 'salesperson'],
  notes: ['notes', 'remark', 'remarks', 'comment', 'comments']
};

function normalizeHeader(value) {
  return String(value || '').toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findColumn(headers, field) {
  const aliases = FIELD_ALIASES[field];
  return headers.find(header => aliases.includes(normalizeHeader(header)));
}

function mapSpreadsheetRows(parsed) {
  const { headers, rows } = parsed;

  return rows.map(row => {
    const lead = {};

    Object.keys(FIELD_ALIASES).forEach(field => {
      const header = findColumn(headers, field);
      lead[field] = header ? String(row[header] || '').trim() : '';
    });

    return lead;
  }).filter(lead => lead.name || lead.phone || lead.email);
}

function mapPdfRows(parsed) {
  return parsed.rows.map(row => {
    const line = String(row['Extracted text'] || '').trim();
    const phoneMatch = line.match(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/);
    const emailMatch = line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);

    let name = line;
    if (phoneMatch) name = name.replace(phoneMatch[0], '');
    if (emailMatch) name = name.replace(emailMatch[0], '');
    name = name.replace(/[|,;:()[\]]/g, ' ').replace(/\s+/g, ' ').trim();

    return {
      name,
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      email: emailMatch ? emailMatch[0].trim() : '',
      source: 'PDF Import',
      budget: '',
      location: '',
      type: '',
      assigned: '',
      notes: line
    };
  }).filter(lead => lead.phone || lead.email);
}

export default function LeadsPage({
  leads,
  allLeads,
  employees,
  onAdd,
  onUpdate,
  onImport,
  search,
  money
}) {
  const [view, setView] = useState('Table');
  const [showImport, setShowImport] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewLeads, setPreviewLeads] = useState([]);
  const [importError, setImportError] = useState('');
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);

  const existingPhones = useMemo(
    () => new Set((allLeads || []).map(lead => String(lead.phone || '').replace(/\D/g, '')).filter(Boolean)),
    [allLeads]
  );

  const duplicateCount = previewLeads.filter(lead => {
    const phone = String(lead.phone || '').replace(/\D/g, '');
    return phone && existingPhones.has(phone);
  }).length;

  const validCount = previewLeads.filter(lead => {
    const phone = String(lead.phone || '').replace(/\D/g, '');
    return lead.name && phone && !existingPhones.has(phone);
  }).length;

  function resetImport() {
    setSelectedFile(null);
    setPreviewLeads([]);
    setImportError('');
    setReading(false);
    setSaving(false);
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewLeads([]);
    setImportError('');
    setReading(true);

    try {
      const parsed = await parseLeadImportFile(file);
      const converted = parsed.pdfText
        ? mapPdfRows(parsed)
        : mapSpreadsheetRows(parsed);

      if (!converted.length) {
        throw new Error(
          parsed.pdfText
            ? 'PDF se phone number ya email nahi mila. Scanned PDF ke liye OCR ki zaroorat hogi.'
            : 'File mein Lead ka Name aur Phone/Email wala data nahi mila. Pehli row mein column headings honi chahiye.'
        );
      }

      setPreviewLeads(converted);
    } catch (error) {
      setImportError(error.message || 'File read nahi ho payi.');
    } finally {
      setReading(false);
    }
  }

  async function handleImport() {
    const rowsToImport = previewLeads.filter(lead => {
      const phone = String(lead.phone || '').replace(/\D/g, '');
      return lead.name && phone && !existingPhones.has(phone);
    });

    if (!rowsToImport.length) {
      setImportError('Import ke liye koi nayi valid Lead nahi hai.');
      return;
    }

    if (rowsToImport.length > 400) {
      setImportError('Ek baar mein maximum 400 Leads import kar sakte hain.');
      return;
    }

    if (typeof onImport !== 'function') {
      setImportError('Import function connect nahi hua. App.js mein onImport prop check karein.');
      return;
    }

    setSaving(true);
    try {
      await onImport(rowsToImport);
      resetImport();
      setShowImport(false);
    } catch (error) {
      setImportError(error.message || 'Leads import nahi ho payi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="module-page module-page--leads">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SALES WORKSPACE</div>
          <h1>Lead management</h1>
          <p>Capture every enquiry, assign ownership, and keep the next action clear.</p>
        </div>

        <div className="heading-actions">
          <button
            className="btn secondary"
            onClick={() => {
              const csv = [
                'id,name,phone,email,source,budget,location,status,assigned,next',
                ...leads.map(l =>
                  [l.id, l.name, l.phone, l.email, l.source, l.budget, l.location, l.status, l.assigned, l.next]
                    .map(v => `"${String(v || '').replace(/"/g, '""')}"`)
                    .join(',')
                )
              ].join('\n');

              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'estateflow-leads.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            ↓ Export CSV
          </button>

          <button className="btn secondary" onClick={() => setShowImport(true)}>
            ↑ Import Leads
          </button>

          <button className="btn primary" onClick={onAdd}>
            ＋ Add lead
          </button>
        </div>
      </div>

      <div className="stats-grid compact-stats">
        <Stat
          label="All leads"
          value={allLeads.length}
          change="In this workspace"
          icon="♧"
          tone="purple"
          foot="Total captured records"
        />
        <Stat
          label="New leads"
          value={allLeads.filter(l => l.status === 'New').length}
          change="Awaiting qualification"
          icon="✦"
          tone="blue"
          foot="Make first contact"
        />
        <Stat
          label="Hot opportunities"
          value={allLeads.filter(l => ['Hot', 'Negotiation'].includes(l.status)).length}
          change="High intent"
          icon="↗"
          tone="orange"
          foot="Prioritise follow-up"
        />
        <Stat
          label="Closed won"
          value={allLeads.filter(l => l.status === 'Won').length}
          change="Successful deals"
          icon="✓"
          tone="green"
          foot="Recorded conversions"
        />
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>All enquiries</h3>
            <p>{leads.length} results · Use status to move a lead through the pipeline</p>
          </div>

          <div className="view-toggle">
            <button
              className={view === 'Table' ? 'selected' : ''}
              onClick={() => setView('Table')}
            >
              ☷ Table
            </button>
            <button
              className={view === 'Pipeline' ? 'selected' : ''}
              onClick={() => setView('Pipeline')}
            >
              ▦ Pipeline
            </button>
          </div>
        </div>

        {view === 'Table' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>LEAD</th>
                  <th>PROPERTY NEED</th>
                  <th>ASSIGNED TO</th>
                  <th>STATUS</th>
                  <th>NEXT FOLLOW-UP</th>
                  <th>UPDATE</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l, i) => (
                  <tr key={l.id}>
                    <td>
                      <div className="contact-cell">
                        <div className={`tiny-avatar av-${i % 4}`}>
                          {(l.name || '?').split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <b>{l.name}</b>
                          <small>{l.id} · {l.phone}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b>{l.type}</b>
                      <small className="cell-sub">{l.location || 'No location'}</small>
                      <small className="cell-sub">{money(l.budget)}</small>
                    </td>
                    <td>
                      <select
                        className="inline-select"
                        value={l.assigned || ''}
                        onChange={e => onUpdate(l.id, { assigned: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {employees.map(e => (
                          <option key={e.id} value={e.name}>{e.name}</option>
                        ))}
                      </select>
                    </td>
                    <td><Status value={l.status} /></td>
                    <td>{l.next || 'Not scheduled'}</td>
                    <td>
                      <select
                        className="inline-select"
                        value={l.status}
                        onChange={e => onUpdate(l.id, { status: e.target.value })}
                      >
                        {['New', 'Qualified', 'Hot', 'Site Visit', 'Negotiation', 'Won', 'Lost'].map(x => (
                          <option key={x} value={x}>{x}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!leads.length && (
              <Empty
                title="No leads found"
                desc={search ? 'Try a different search.' : 'Add your first lead to start building a pipeline.'}
              />
            )}
          </div>
        ) : (
          <div className="kanban">
            {['New', 'Qualified', 'Hot', 'Site Visit', 'Negotiation', 'Won'].map(stage => (
              <div className="kanban-col" key={stage}>
                <div className="kanban-head">
                  <span>{stage}</span>
                  <b>{leads.filter(l => l.status === stage).length}</b>
                </div>
                {leads.filter(l => l.status === stage).map(l => (
                  <div className="kanban-card" key={l.id}>
                    <small>{l.id}</small>
                    <b>{l.name}</b>
                    <span>{l.location}</span>
                    <strong>{money(l.budget)}</strong>
                    <select
                      value={l.status}
                      onChange={e => onUpdate(l.id, { status: e.target.value })}
                    >
                      {['New', 'Qualified', 'Hot', 'Site Visit', 'Negotiation', 'Won', 'Lost'].map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {showImport && (
        <div
          className="modal-overlay"
          onClick={event => {
            if (event.target === event.currentTarget && !saving) {
              setShowImport(false);
              resetImport();
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            className="panel"
            style={{
              width: 'min(900px, 100%)',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--panel, #fff)',
              padding: 24
            }}
          >
            <div className="panel-head">
              <div>
                <h3>Import Leads</h3>
                <p>Upload CSV, Excel or a text-based PDF file</p>
              </div>
              <button
                className="btn secondary"
                disabled={saving}
                onClick={() => {
                  setShowImport(false);
                  resetImport();
                }}
              >
                ✕ Close
              </button>
            </div>

            <div style={{ margin: '18px 0' }}>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.pdf"
                onChange={handleFileChange}
              />
              <p className="cell-sub" style={{ marginTop: 8 }}>
                CSV / XLS / XLSX / PDF · Spreadsheet ki first row mein column headings honi chahiye.
              </p>
            </div>

            {selectedFile && (
              <p><b>Selected file:</b> {selectedFile.name}</p>
            )}

            {reading && <p>File read ho rahi hai, please wait...</p>}

            {importError && (
              <div
                role="alert"
                style={{
                  padding: 12,
                  margin: '12px 0',
                  borderRadius: 8,
                  background: '#fff0f0',
                  color: '#a12626'
                }}
              >
                {importError}
              </div>
            )}

            {!!previewLeads.length && (
              <>
                <div className="stats-grid compact-stats" style={{ margin: '16px 0' }}>
                  <Stat label="Found in file" value={previewLeads.length} />
                  <Stat label="Ready to import" value={validCount} />
                  <Stat label="Duplicates" value={duplicateCount} />
                </div>

                <div className="table-wrap" style={{ maxHeight: 300, overflow: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>NAME</th>
                        <th>PHONE</th>
                        <th>EMAIL</th>
                        <th>LOCATION</th>
                        <th>BUDGET</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewLeads.slice(0, 50).map((lead, index) => {
                        const phone = String(lead.phone || '').replace(/\D/g, '');
                        const duplicate = phone && existingPhones.has(phone);

                        return (
                          <tr key={`${index}-${lead.phone}`}>
                            <td>{lead.name || 'Missing'}</td>
                            <td>{lead.phone || 'Missing'}</td>
                            <td>{lead.email || '—'}</td>
                            <td>{lead.location || '—'}</td>
                            <td>{lead.budget || '—'}</td>
                            <td>{duplicate ? 'Duplicate' : ''}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {previewLeads.length > 50 && (
                  <p className="cell-sub">Preview mein pehli 50 entries dikhayi gayi hain. Import count mein saari entries check hongi.</p>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                  <button
                    className="btn secondary"
                    disabled={saving}
                    onClick={resetImport}
                  >
                    Remove file
                  </button>
                  <button
                    className="btn primary"
                    disabled={saving || validCount === 0}
                    onClick={handleImport}
                  >
                    {saving ? 'Importing...' : `Import ${validCount} Leads`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
