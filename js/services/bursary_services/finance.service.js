import { get, create, update, remove, api_fetch, clear_cache } from "../../database/db.js";

// lists are not cached, money figures should always be fresh
const getList = async (path) => {

    return get(`/finance${path}`, (err, res) => {

        if (err) throw new Error(err.message);

        return res.data;
    });
}

const createItem = (path, data, callback) => create(`/finance${path}`, data, callback);

const updateItem = (path, data, callback) => update(`/finance${path}`, data, callback);

const removeItem = (path, callback) => remove(`/finance${path}`, callback);

const voidPayment = async (data, callback) => {

    const response = await api_fetch('/finance/student/payment/void', { method: 'PATCH', body: JSON.stringify(data) });
    const json = await response.json();

    if (!response.ok) return callback(json, null);

    clear_cache();

    return callback(null, json);
}

export { getList, createItem, updateItem, removeItem, voidPayment };
