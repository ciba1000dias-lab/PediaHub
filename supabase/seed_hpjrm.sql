-- Seed inicial HPJRM. No inventa la 14.ª indisponibilidad: las 13 conocidas quedan cerradas y la 14.ª se mantiene pendiente de identificación.
insert into public.areas(code,name,physical_spaces,operational_spaces,sort_order) values
('UE','Urgencia / Emergencia',2,2,1),
('MISC','Miscelánea',51,46,2),
('R1','Respiratorio 1',27,19,3),
('R2','Respiratorio 2',24,24,4),
('OTHER','Otras áreas',4,3,5)
on conflict(code) do update set name=excluded.name,physical_spaces=excluded.physical_spaces,operational_spaces=excluded.operational_spaces,sort_order=excluded.sort_order;

insert into public.beds(area_id,code,label,kind,status)
select a.id,'E'||g,'Emergencia '||g,'emergency','free' from public.areas a cross join generate_series(1,2) g where a.code='UE'
on conflict(code) do nothing;

insert into public.beds(area_id,code,label,kind,status)
select a.id,'M'||g,
 case
  when g between 1 and 5 then 'Cama '||g||' · Cub 1'
  when g between 6 and 11 then 'Cama '||g||' · Cub 2'
  when g between 12 and 17 then 'Cama '||g||' · Cub 3'
  when g between 18 and 23 then 'Cuna '||g||' · Cub 4'
  when g between 24 and 30 then 'Cama '||g||' · Cub 5'
  when g between 31 and 33 then 'Cama '||g||' · Cub 6'
  when g between 34 and 35 then 'Cuna '||g||' · Cub 6'
  when g between 36 and 41 then 'Cama '||g||' · Cub 7'
  else 'Cuna EDA '||g||' · Cub 8'
 end,
 case when g between 18 and 23 or g between 34 and 35 or g between 42 and 49 then 'crib' else 'bed' end,
 case when g between 1 and 5 then 'closed' else 'free' end
from public.areas a cross join generate_series(1,49) g where a.code='MISC'
on conflict(code) do nothing;

insert into public.beds(area_id,code,label,kind,status)
select a.id,'R1-'||g,
 case
  when g<=2 then 'Cuna '||g||' · Cub 1'
  when g between 3 and 6 then 'Cama '||g||' · Cub 1'
  when g between 7 and 8 then 'Cama '||g||' · semi-aislado · Cub 1'
  when g between 9 and 14 then 'Cuna '||g||' · Cub 2'
  when g between 15 and 20 then 'Cama '||g||' · Cub 3'
  when g between 21 and 26 then 'Cama '||g||' · Cub 4'
  else 'Cama 27 · corredor'
 end,
 case when g<=2 or g between 9 and 14 then 'crib' else 'bed' end,
 case when g between 1 and 8 then 'closed' else 'free' end
from public.areas a cross join generate_series(1,27) g where a.code='R1'
on conflict(code) do nothing;

insert into public.beds(area_id,code,label,kind,status)
select a.id,'R2-'||g,
 case
  when g=31 then 'Cuna 31 · Habitación izq. 2'
  when g=39 then 'Cuna 39 · Habitación der. 1'
  when g in (28,29,37,38) then 'Cama '||g||' · Habitación izq. 1'
  when g in (30,31,35,36) then 'Cama '||g||' · Habitación izq. 2'
  when g in (33,34) then 'Cama '||g||' · Habitación izq. 3'
  when g in (39,40,48,49) then 'Cama '||g||' · Habitación der. 1'
  when g in (41,42,46,47) then 'Cama '||g||' · Habitación der. 2'
  else 'Cama '||g||' · Habitación der. 3'
 end,
 case when g in (31,39) then 'crib' else 'bed' end,'free'
from public.areas a cross join (select unnest(array[28,29,37,38,30,31,35,36,33,34,39,40,48,49,41,42,46,47,44,45]) g) x
where a.code='R2'
on conflict(code) do nothing;

insert into public.beds(area_id,code,label,kind,status)
select a.id,'O-'||g,'Espacio físico pendiente '||g,'bed','free'
from public.areas a cross join generate_series(1,4) g where a.code='OTHER'
on conflict(code) do nothing;
