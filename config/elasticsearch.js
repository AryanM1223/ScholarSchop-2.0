const { Client } = require('@elastic/elasticsearch');

const client = new Client({
  node: 'http://localhost:9200', // Replace with your Elasticsearch URL
  auth: {
    username: process.env.ELASTICSEARCH_USERNAME || 'elastic', // Replace with credentials
    password: process.env.ELASTICSEARCH_PASSWORD || 'changeme',
  },
});

module.exports = client;
