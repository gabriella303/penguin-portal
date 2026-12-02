-- Update 3: video transcripts (from the on-screen captions)
alter table public.lessons add column if not exists transcript text;
update public.lessons set transcript = '1. This is ClickUp. The left sidebar is how you get everywhere.
2. Spaces hold our work: Company Tasks, Properties, CRM, Imports, Documents and Templates.
3. Properties space: the Properties list (every property) and the Maintenance list.
4. CRM space: Contractors, Tenants and Landlords.
5. Click the list name at the top to jump between lists in the same space.
6. Inside a list, properties are grouped by status — Onboarding, To Let, Ending Management and so on.' where id = '00000000-0000-0000-0004-000000000001';
update public.lessons set transcript = '1. Click Inbox at the top of the sidebar to see your notifications.
2. Primary holds the important ones. Other, Later and Cleared are the other tabs.
3. Snoozed items go to Later; handled items go to Cleared.
4. Click a notification to open the task. Use ''Clear all'' when you have dealt with everything.
5. Assigned Comments shows comments someone has asked YOU to action.
6. Direct messages and channels are further down the sidebar.' where id = '00000000-0000-0000-0004-000000000002';
update public.lessons set transcript = '1. Click My Tasks in the sidebar.
2. ''Assigned to me'' lists every task and subtask with your name on it.
3. Recents takes you straight back to properties you opened recently.
4. Today & Overdue - start your day here and clear overdue items first.
5. Overdue due dates show in red in any list.' where id = '00000000-0000-0000-0004-000000000003';
update public.lessons set transcript = '1. Click a property name to open it.
2. The top shows the property name, status, assignees, dates and priority.
3. The status badge shows where the property is in its journey.
4. Fields hold the property details. These fields drive the automations.
5. Subtasks are the work. Each one is named Property — Stage — Task.
6. The right-hand panel holds comments and the activity history.' where id = '00000000-0000-0000-0004-000000000004';
update public.lessons set transcript = '1. Find your subtask in the property''s subtask list and click it.
2. It shows who owns it (here the Admin team) and when it is due.
3. When the work is done, click the tick next to the status to mark it Complete.
4. Or open the status menu and choose COMPLETE.
5. Completed subtasks show a green tick. Completing subtasks is what moves the property on.' where id = '00000000-0000-0000-0004-000000000005';
update public.lessons set transcript = '1. Open the property and scroll to the bottom of the subtasks. Click ''+ Add Property''.
2. Type the name in the same style: Property — what needs doing.
3. Use the icons to set assignee, due date and priority, then click Save.
4. These events are not automated - add the task yourself.
5. A brand-new property is added with ''+ Property'' at the top of the Properties list.' where id = '00000000-0000-0000-0004-000000000006';
update public.lessons set transcript = '1. Open the task. Assignees, Dates and Priority are at the top.
2. Click the assignee to choose a person or team.
3. Click the due date to pick a new date from the calendar.
4. Click Priority to flag it Urgent, High, Normal or Low.' where id = '00000000-0000-0000-0004-000000000007';
update public.lessons set transcript = '1. Comments live in the right-hand panel of every task.
2. Type your comment. Type @ and a name to notify a colleague.
3. Need someone to act? Assign the comment — it appears in their Assigned Comments until resolved.
4. The panel also shows the history of the property — who changed what, and when.' where id = '00000000-0000-0000-0004-000000000008';
update public.lessons set transcript = '1. Channels and Direct Messages are in the sidebar.
2. Click a channel — General is for the whole team.
3. Type your message in the box at the bottom.
4. Press Enter or click send.
5. For a private message, click ''+ New message'' and pick a colleague.' where id = '00000000-0000-0000-0004-000000000009';
update public.lessons set transcript = '1. Scroll to the bottom of the property to the Attachments section.
2. Drag a file onto ''Drop files here'', or click browse.
3. Uploaded files appear as thumbnails, like this floor plan.
4. Certificates also have their own file fields — Gas Certificate, EICR, EPC, Licence and more.' where id = '00000000-0000-0000-0004-000000000010';
update public.lessons set transcript = '1. Click Search at the top, or press Ctrl/Cmd + K.
2. Type part of the address or name.
3. Results show the property and all of its subtasks. Click to open.
4. You''re straight into the property.' where id = '00000000-0000-0000-0004-000000000011';
update public.lessons set transcript = '1. List view shows properties as rows, grouped by status.
2. Board view shows each status as a column.
3. Filter narrows the list. Here it hides COMPLETE properties.
4. Click the arrow next to a task to expand its subtasks in the list.' where id = '00000000-0000-0000-0004-000000000012';
update public.lessons set transcript = '1. Company Tasks holds internal work, with lists per person.
2. Set ''Delegate to'' to the person you are handing the task to.
3. ''Delegated By'' fills in automatically with your name.
4. Delegating also adds the task to their list.' where id = '00000000-0000-0000-0004-000000000013';
update public.lessons set transcript = '1. Download ClickUp and sign in with your work email.
2. Perfect for site visits, empty-property checks and key handovers.
3. Photos you upload on your phone land in the same Attachments section.' where id = '00000000-0000-0000-0004-000000000014';
update public.lessons set transcript = '1. Every property moves through these statuses, left to right.
2. Golden rule: fields first, then the status change.
3. The statuses live in this menu on every property.
4. The activity panel shows a property''s journey — each status change and who made it.
5. Some moves happen by themselves — some you make by hand.' where id = '00000000-0000-0000-0004-000000000015';
update public.lessons set transcript = '1. Click ''+ Property'' and type the address.
2. It starts in NEW PROPERTY. Click Create Property.
3. ClickUp adds the lead subtasks: Review lead, and Research property (Management).
4. Follow Up Date is set 7 days ahead. Each time it arrives you get ''Follow up with lead''.' where id = '00000000-0000-0000-0004-000000000016';
update public.lessons set transcript = '1. Open the property and find the Closed Reason field.
2. Choose Not Proceeding — ClickUp archives it for you.' where id = '00000000-0000-0000-0004-000000000017';
update public.lessons set transcript = '1. Finish the lead subtasks first.
2. You''ll then get ''Confirm completion date and enter in ClickUp''.
3. Enter the Completion Date field.
4. Complete the last subtask — the property moves to Onboarding by itself (ClickBot in the activity).' where id = '00000000-0000-0000-0004-000000000018';
update public.lessons set transcript = '1. Onboarding creates 12 subtasks for Admin and Management.
2. Fill the fields in this exact order.
3. Tick Has Gas Supply first, then Communal Areas if there are any.
4. Licence: Selective or HMO adds a licence application subtask.
5. Refurb Required: No Refurb, Snagging, Minor or Full.
6. No Refurb, Snagging or Minor adds the certificate subtasks now. Full waits until Active.
7. Finally set Lease Status — Tenanted or Vacant.' where id = '00000000-0000-0000-0004-000000000019';
update public.lessons set transcript = '1. Set Lease Status to Tenanted.
2. 14 tenanted subtasks are added: tenant details, ID, rent, agreement, Right to Rent, deposit...
3. ... notices, intro call, SleekTech set-up, inspection, rent review and arrears check.
4. With Has Gas Supply ticked you also get the Gas Safety Certificate subtask.' where id = '00000000-0000-0000-0004-000000000020';
update public.lessons set transcript = '1. Set Lease Status to Vacant.
2. 5 vacant subtasks are added: key tag, invoices, property report, landlord report, utilities.
3. On the Completion Date: Collect Keys, Install key box, Change locks.
4. Every 2 weeks while vacant: an Empty Property Check for Refurbs.' where id = '00000000-0000-0000-0004-000000000021';
update public.lessons set transcript = '1. Complete the onboarding subtasks, including Onboarding sign-off.
2. Open the status menu and choose the next status.
3. Pick the status based on Refurb Required and Lease Status.' where id = '00000000-0000-0000-0004-000000000022';
update public.lessons set transcript = '1. BEFORE moving to Refurb, enter the Refurb Start Date and Refurb Completed Date.
2. On arrival: scope, 2-3 quotes, margin, send quotes, agree contractor, confirm dates.
3. Dates drive the works-start and works-end subtasks.
4. When works and cleaning are done, move to TO LET (vacant) or ACTIVE (tenanted) by hand.' where id = '00000000-0000-0000-0004-000000000023';
update public.lessons set transcript = '1. Refurb Required = Snagging.
2. Snagging subtasks follow the dates you enter.
3. Leaving Refurb is manual: move to To Let or Active.' where id = '00000000-0000-0000-0004-000000000024';
update public.lessons set transcript = '1. Every Friday ClickUp adds these two subtasks.
2. Upload site photos to the property so the landlord update is easy.
3. Note what was found in a comment and @mention anyone who needs to know.' where id = '00000000-0000-0000-0004-000000000025';
update public.lessons set transcript = '1. When a property arrives in TO LET, marketing subtasks are created.
2. Agree rent, To Let board, photos, put on the market, landlord update, viewings.
3. Recurring updates keep the landlord informed.' where id = '00000000-0000-0000-0004-000000000026';
update public.lessons set transcript = '1. Update Lease Status as the let progresses: Offer Accepted, Referencing Passed...
2. Offer Accepted → send referencing link; applicant accepted.
3. Referencing Passed → update landlord, SleekTech, Tenancy Start Date, Right to Rent, DocuSign.
4. Agreement signed by tenant → ''signed by Mountview'' subtask.
5. Finish everything and it goes Active by itself.' where id = '00000000-0000-0000-0004-000000000027';
update public.lessons set transcript = '1. On arrival in ACTIVE: DPS deposit, SleekTech check, welcome pack, landlord update, letting fee, utilities.
2. You also get ''Check Dates'' for Admin.
3. Fill in Date of Last Increase — rent review subtasks arrive 90 days before the next increase.' where id = '00000000-0000-0000-0004-000000000028';
update public.lessons set transcript = '1. Set Lease Status to Notice Given.
2. 12 move-out subtasks: notice check, landlord, rent, deposit, inspections, keys, SleekTech, sign-off.
3. When all are done, ClickBot sets it Vacant, moves it to To Let and posts this comment.
4. Marketing starts again automatically. Want a refurb instead? Change the status to Refurb.' where id = '00000000-0000-0000-0004-000000000029';
update public.lessons set transcript = '1. Move the property to ENDING MANAGEMENT by hand.
2. Two subtasks: ask the new owner to keep Mountview, and confirm the Leaving Date.
3. Enter the Leaving Date — handover subtasks arrive 10 days before it.
4. Finish the handover and it archives itself.' where id = '00000000-0000-0000-0004-000000000030';
update public.lessons set transcript = '1. Each certificate has an expiry date field on the property.
2. Reminder subtasks appear ahead of each expiry.
3. A reminder only appears if the date is filled in - enter every expiry date.' where id = '00000000-0000-0000-0004-000000000031';
update public.lessons set transcript = '1. Tick Communal Areas.
2. 7 communal subtasks: FRA, fire alarm, emergency lighting, PAT, notice board, insurance, cleaning.
3. On the 1st of each month the Emergency Lighting Test date resets, creating the monthly test.' where id = '00000000-0000-0000-0004-000000000032';
update public.lessons set transcript = '1. Set Licence to Selective or HMO.
2. ''Prepare selective / HMO licence application'' is created for Admin.
3. Enter the Licence Expiry — renewal reminder arrives 120 days before.' where id = '00000000-0000-0000-0004-000000000033';
update public.lessons set transcript = '1. Fill in Date of Last Increase. On that date, Date of Next Increase is set 365 days ahead.
2. Accounts gets the rent review tasks automatically.' where id = '00000000-0000-0000-0004-000000000034';
update public.lessons set transcript = '1. Repairs live in the Maintenance list in the Properties space.
2. Each job gets 4 subtasks: log & triage, instruct contractor, confirm complete, pay & charge.
3. Category = Damp / mould adds ''Respond within 24 hours''.
4. Approval over £200 is a manual step.' where id = '00000000-0000-0000-0004-000000000035';
update public.lessons set transcript = '1. Contractors live in CRM → Contractors. Click ''+ Contractor''.
2. New contractors start as Pending Documents with a ''Collect documents'' subtask.
3. Keep the Insurance Expiry date up to date.' where id = '00000000-0000-0000-0004-000000000036';
update public.lessons set transcript = '1. Tenants live in CRM → Tenants, grouped by status.
2. Add a tenant with ''+ Tenant''.
3. ClickUp reminds you before Right to Rent expires.' where id = '00000000-0000-0000-0004-000000000037';
update public.lessons set transcript = '1. Move the tenant to IN ARREARS. Date In Arrears is set to today.
2. ClickUp adds each chase on schedule.
3. The subtasks appear under the tenant, like Tell Landlord and Final chase.' where id = '00000000-0000-0000-0004-000000000038';
update public.lessons set transcript = '1. Landlords live in CRM → Landlords.
2. Landlord tasks are created for you.' where id = '00000000-0000-0000-0004-000000000039';
update public.lessons set transcript = '1. Imports → Import Facilities holds properties waiting to come in.
2. Set a task''s status to Import — Make.com and the import agent create it in Properties.
3. Imported properties land in New Property — move them by hand to their real status.' where id = '00000000-0000-0000-0004-000000000040';
update public.lessons set transcript = '1. Golden rule: fields first, then the status change.
2. Usually a field was filled in AFTER the status changed, so its automation never ran.
3. Fix: add the missing subtasks by hand with ''+ Add Property'' (names are in the SOP, Appendix B).' where id = '00000000-0000-0000-0004-000000000041';
update public.lessons set transcript = '1. Moving a property back and forward repeats its automations.
2. Find the duplicate subtasks in the list.
3. Keep the one with history, delete the rest.' where id = '00000000-0000-0000-0004-000000000042';
update public.lessons set transcript = '1. Open the status menu and choose the right status.
2. Golden rule: fields first, then the status change.
3. Check the activity panel to see who changed what — and spot duplicates to clean up.' where id = '00000000-0000-0000-0004-000000000043';
