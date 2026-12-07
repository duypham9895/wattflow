-- Extend public.cycles.type check constraint to allow all 10 M4 goal-specific season types
DO $$
DECLARE
  c_name text;
BEGIN
  FOR c_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'cycles'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ~* '\ytype\y'
  LOOP
    EXECUTE format('ALTER TABLE public.cycles DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  ALTER TABLE public.cycles
    ADD CONSTRAINT cycles_type_check
    CHECK (
      type IN (
        'base_cut_16w',
        'cut_8w',
        'cut_12w',
        'maintenance_4w',
        'performance_12w',
        'endurance_build_12w',
        'time_crunched_8w',
        'climbing_8w',
        'group_ride_8w',
        'return_to_ride_4w'
      )
    );
END $$;
