module.exports = {
  reactStrictMode: true,
  env: {
    API_URL: process.env.API_URL,
    ANOTHER_SECRET: process.env.ANOTHER_SECRET,
  },
  webpack: (config) => {
    // Custom webpack configuration can go here
    return config;
  },
};