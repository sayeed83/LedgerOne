# CRM Module Permission Matrix (Part 9 — CRM, ADR-032–ADR-035)

| Permission Key | Action | Description | Default Dev Role Grant |
|---|---|---|---|
| `crm.lead.view` | `VIEW` | View or list CRM Leads | `Sales Manager` |
| `crm.lead.create` | `CREATE` | Create a new Lead (LED-001) | `Sales Manager` |
| `crm.lead.edit` | `EDIT` | Update Lead details and mark contacted | `Sales Manager` |
| `crm.lead.qualify` | `APPROVE` | Qualify, re-qualify, or disqualify a Lead (LED-003) | `Sales Manager` |
| `crm.lead.convert` | `APPROVE` | Convert a Qualified Lead to an Opportunity (LED-002) | `Sales Manager` |
| `crm.opportunity.view` | `VIEW` | View or list CRM Opportunities | `Sales Manager` |
| `crm.opportunity.create` | `CREATE` | Create an Opportunity directly or from a Qualified Lead | `Sales Manager` |
| `crm.opportunity.edit` | `EDIT` | Update open Opportunity details | `Sales Manager` |
| `crm.opportunity.stage` | `EDIT` | Move an open Opportunity between pipeline stages | `Sales Manager` |
| `crm.opportunity.close` | `APPROVE` | Close an open Opportunity as Won or Lost (OPP-003, OPP-004) | `Sales Manager` |
| `crm.activity.view` | `VIEW` | View or list CRM Activities | `Sales Manager` |
| `crm.activity.create` | `CREATE` | Schedule or retroactively log an Activity (ACT-001, ACT-002) | `Sales Manager` |
| `crm.activity.edit` | `EDIT` | Update a Scheduled Activity | `Sales Manager` |
| `crm.activity.complete` | `APPROVE` | Complete or cancel a Scheduled Activity | `Sales Manager` |
| `crm.customer.view` | `VIEW` | View or list CRM-context Customers | `Sales Manager` |
| `crm.customer.create` | `CREATE` | Create a CRM Customer (CRC-001, CRC-002) | `Sales Manager` |
| `crm.customer.edit` | `EDIT` | Update CRM Customer details or Sales cross-reference | `Sales Manager` |
| `crm.customer.assign_owner` | `APPROVE` | Reassign relationship owner (Ch.74.13) | `Sales Manager` |
