import { createClient } from "@supabase/supabase-js";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = 1500;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let companiesQuery = supabase.from('companies').select('*', { count: 'exact' }).neq('is_hidden', true).order('id', { ascending: false }).range(from, to);
    let investorsQuery = supabase.from('vc_firms').select('*', { count: 'exact' }).neq('is_hidden', true).range(from, to);
    let grantsQuery = supabase.from('grants').select('*', { count: 'exact' }).range(from, to);

    if (query) {
      companiesQuery = companiesQuery.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
      investorsQuery = investorsQuery.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
      grantsQuery = grantsQuery.or(`title.ilike.%${query}%,description.ilike.%${query}%,funder_name.ilike.%${query}%`);
    }

    const [
      { data: companies, count: companiesCount, error: companiesError },
      investorsRes,
      { data: grants, count: grantsCount, error: grantsError },
    ] = await Promise.all([companiesQuery, investorsQuery, grantsQuery]);

    // Fall back to an unfiltered investor query if is_hidden isn't present yet.
    let { data: investors, count: investorsCount, error: investorsError } = investorsRes;
    if (investorsError) {
      let fb = supabase.from('vc_firms').select('*', { count: 'exact' }).range(from, to);
      if (query) fb = fb.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
      ({ data: investors, count: investorsCount, error: investorsError } = await fb);
    }

    if (companiesError) console.error('Companies search error:', companiesError);
    if (investorsError) console.error('Investors search error:', investorsError);
    if (grantsError) console.error('Grants search error:', grantsError);

    // Surface claimed companies first so the top of the directory is companies
    // that have claimed and filled out their profile. Array.sort is stable, so
    // within each group the id-desc (newest-first) order from the query holds.
    const isClaimed = (c) => !!(
      c.claim_status === 'approved' ||
      c.clerk_organization_id ||
      c.claimed_by_clerk_user_id ||
      c.clerk_user_id
    );
    const orderedCompanies = (companies || []).slice()
      .sort((a, b) => (isClaimed(b) ? 1 : 0) - (isClaimed(a) ? 1 : 0));

    return Response.json({
      companies: orderedCompanies,
      investors: investors || [],
      grants: grants || [],
      meta: {
        page,
        limit,
        companiesTotal: companiesCount || 0,
        investorsTotal: investorsCount || 0,
        grantsTotal: grantsCount || 0,
      }
    });

  } catch (error) {
    console.error('Search error:', error);
    return Response.json({ message: "Error performing search" }, { status: 500 });
  }
}