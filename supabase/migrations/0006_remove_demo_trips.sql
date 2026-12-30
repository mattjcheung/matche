-- Removes the demo account's placeholder trips and everything attached to them
-- (bookings, costs, to-dos, itinerary, journal entries, reviews, packing…), plus
-- its placeholder passport and trip ideas. Friends' demo trips stay.
--
-- Only the listed demo ids are touched, so trips created in the app are kept.
-- Anything added to a demo trip in the app is deleted with it. Safe to re-run.
do $$
declare
  demo text[] := array[
    'trip_japan', 'trip_tasmania', 'trip_patagonia', 'trip_iberia',
    'trip_nz_south_2018', 'trip_vietnam_2019', 'trip_bali_2022', 'trip_singapore_2023',
    'trip_fiji_2023', 'trip_korea_2024', 'trip_nz_north_2025', 'trip_srilanka_2026'];
begin
  -- These have no foreign key to their parent, so they don't cascade.
  delete from public.expense_splits where expense_id in (select id from public.expenses where trip_id = any (demo));
  delete from public.trip_stop_plans where stop_id in (select id from public.trip_stops where trip_id = any (demo));
  delete from public.journal_media where entry_id in (select id from public.journal_entries where trip_id = any (demo));

  -- Every other trip table cascades from here.
  delete from public.trips where id = any (demo);

  delete from public.travel_documents where id = 'doc_matthew_passport';
  delete from public.trip_ideas where id in ('idea_vietnam', 'idea_portugal', 'idea_iceland', 'idea_peru', 'idea_morocco', 'idea_tasmania');
end $$;
