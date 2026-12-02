// Serve the same filters, pagination and metadata outside the article list's
// streaming loading boundary, so the infographic cards work without scripts.
export { default, generateMetadata } from '../../news/(list)/page';
