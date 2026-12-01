// A test account from the bundled mock data. Real accounts live on the
// backend later; this type is only for the login flow test accounts.
export type MockUser = {
  id: string;
  name: string;
  email: string;
  password: string;
};
