type Profile = {
  id: string;
  displayName: string;
  publicHandle?: string;
  emailConfirmed?: boolean;
  bio?: string;
  imageUrl?: string;
};

type Photo = {
  id: string;
  url: string;
};

type User = {
  id: string;
  email: string;
  displayName: string;
  publicHandle?: string;
  emailConfirmed?: boolean;
  imageUrl?: string;
};
