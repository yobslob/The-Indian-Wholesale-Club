-- D-233: the database reads a listing's words as packages/shared does: the same cases, loaded by scripts/db-test.mjs from
-- packages/shared/tests/fixtures/quality-words.json (tests/quality-words.test.ts runs them there).
begin;
do $$
declare
  c jsonb;
begin
  for c in select jsonb_array_elements(body -> 'weights') from tests.fixtures where name = 'quality-words' loop
    perform tests.assert(public._words_grams(c ->> 'text') is not distinct from (c ->> 'grams')::integer,
      format('"%s" states %s g, read as %s', c ->> 'text', coalesce(c ->> 'grams', 'no'), public._words_grams(c ->> 'text')));
  end loop;
  for c in select jsonb_array_elements(body -> 'names') from tests.fixtures where name = 'quality-words' loop
    perform tests.assert(public._tidy_name(c ->> 'name', (c ->> 'food')::boolean) = c ->> 'tidy',
      format('"%s" is named "%s", got "%s"', c ->> 'name', c ->> 'tidy', public._tidy_name(c ->> 'name', (c ->> 'food')::boolean)));
  end loop;
end $$;
select tests.assert((select jsonb_array_length(body -> 'weights') > 20 from tests.fixtures where name = 'quality-words'), 'the cases were read');
select tests.assert(public._name_weight('Protein Chips 5g Protein') is null, 'a nutrient claim is not the pack a card shows');
select tests.assert(public._name_weight('Haldiram''s Bhujia 400g') = '400 g', 'the name''s own weight is');
rollback;
