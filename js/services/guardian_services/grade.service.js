import { cache_data, get } from "../../database/db.js"

export default async function getWardGrades(callback) {

    return cache_data('grades:all', async () => {

        const data = await get('/grade/guardian/ward/grades', (err, data) => {

            if (err) callback(err);

            return data;
        })

        return data;
    })
}