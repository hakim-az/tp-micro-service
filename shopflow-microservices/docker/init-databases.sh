#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
  CREATE DATABASE shopflow_users;
  CREATE DATABASE shopflow_products;
  CREATE DATABASE shopflow_orders;
  CREATE DATABASE shopflow_payments;
  CREATE DATABASE shopflow_notifications;
EOSQL
