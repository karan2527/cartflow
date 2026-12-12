import api from "../../utils/axiosConfig";
const postQuery = async (contactData) => {
  const response = await api.post(`enquiry`, contactData);
  if (response.data) {
    return response.data;
  }
};

export const contactService = {
  postQuery,
};
